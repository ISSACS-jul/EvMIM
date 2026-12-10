use include_dir::{include_dir, Dir};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::io::Read;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{Emitter, Manager};
use tauri_plugin_opener::OpenerExt;

// Embebe la carpeta dist/ generada por `npm run build` dentro del binario final
static DIST_DIR: Dir<'_> = include_dir!("$CARGO_MANIFEST_DIR/../dist");

// Lock global para lectura/escritura segura de evmim_db.json
static DB_FILE_LOCK: Mutex<()> = Mutex::new(());

// Estado del servidor web cuando se inicia desde la interfaz gráfica
struct WebServerHandle {
    stop_flag: Arc<AtomicBool>,
    url: String,
}

static WEB_SERVER_STATE: Mutex<Option<WebServerHandle>> = Mutex::new(None);

fn resolver_carpeta_datos_sistema() -> Result<PathBuf, String> {
    #[cfg(target_os = "windows")]
    let base = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .ok_or_else(|| "No se encontró LOCALAPPDATA".to_string())?;

    #[cfg(target_os = "macos")]
    let base = std::env::var_os("HOME")
        .map(|h| PathBuf::from(h).join("Library/Application Support"))
        .ok_or_else(|| "No se encontró HOME".to_string())?;

    #[cfg(all(unix, not(target_os = "macos")))]
    let base = std::env::var_os("XDG_DATA_HOME")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|h| PathBuf::from(h).join(".local/share")))
        .ok_or_else(|| "No se encontró HOME ni XDG_DATA_HOME".to_string())?;

    let dir = base.join("com.evaluador.desktop");
    if !dir.exists() {
        std::fs::create_dir_all(&dir)
            .map_err(|e| format!("No se pudo crear la carpeta de datos: {}", e))?;
    }
    Ok(dir)
}

fn resolver_carpeta_datos_tauri(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_local_data_dir()
        .or_else(|_| app.path().app_data_dir())
        .or_else(|_| resolver_carpeta_datos_sistema())
        .map_err(|e| format!("No se pudo obtener la ruta de almacenamiento: {}", e))?;

    if !dir.exists() {
        std::fs::create_dir_all(&dir)
            .map_err(|e| format!("No se pudo crear la carpeta de datos: {}", e))?;
    }
    Ok(dir)
}

fn content_type_por_ruta(path: &str) -> &'static str {
    let ext = path.rsplit('.').next().unwrap_or("").to_lowercase();
    match ext.as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "wasm" => "application/wasm",
        _ => "application/octet-stream",
    }
}

fn leer_archivo_db(db_path: &PathBuf) -> String {
    let _guard = DB_FILE_LOCK.lock().unwrap();
    if !db_path.exists() {
        return "{}".to_string();
    }
    std::fs::read_to_string(db_path).unwrap_or_else(|_| "{}".to_string())
}

fn escribir_archivo_db(db_path: &PathBuf, contenido: &str) -> Result<(), String> {
    let _guard = DB_FILE_LOCK.lock().unwrap();
    if let Some(parent) = db_path.parent() {
        if !parent.exists() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("Error creando carpeta: {}", e))?;
        }
    }
    std::fs::write(db_path, contenido)
        .map_err(|e| format!("Error escribiendo evmim_db.json: {}", e))
}

fn manejar_peticion_web(mut req: tiny_http::Request, db_path: &PathBuf) {
    let url_raw = req.url().to_string();
    let path_clean = url_raw.split('?').next().unwrap_or("/");

    // API de almacenamiento sincronizado
    if path_clean == "/api/storage" {
        match req.method() {
            tiny_http::Method::Get => {
                let body = leer_archivo_db(db_path);
                let resp = tiny_http::Response::from_string(body).with_header(
                    tiny_http::Header::from_bytes("Content-Type", "application/json; charset=utf-8")
                        .unwrap(),
                );
                let _ = req.respond(resp);
            }
            tiny_http::Method::Post | tiny_http::Method::Put => {
                let mut body = String::new();
                if req.as_reader().read_to_string(&mut body).is_ok() {
                    match escribir_archivo_db(db_path, &body) {
                        Ok(_) => {
                            let resp = tiny_http::Response::from_string(r#"{"ok":true}"#)
                                .with_header(
                                    tiny_http::Header::from_bytes(
                                        "Content-Type",
                                        "application/json; charset=utf-8",
                                    )
                                    .unwrap(),
                                );
                            let _ = req.respond(resp);
                        }
                        Err(e) => {
                            let resp = tiny_http::Response::from_string(e).with_status_code(500);
                            let _ = req.respond(resp);
                        }
                    }
                } else {
                    let _ = req.respond(tiny_http::Response::empty(400));
                }
            }
            _ => {
                let _ = req.respond(tiny_http::Response::empty(405));
            }
        }
        return;
    }

    // Servir archivos estáticos embebidos de dist/
    let rel_path = path_clean.trim_start_matches('/');
    let file = if rel_path.is_empty() {
        DIST_DIR.get_file("index.html")
    } else {
        DIST_DIR
            .get_file(rel_path)
            .or_else(|| DIST_DIR.get_file("index.html"))
    };

    if let Some(f) = file {
        let mime = content_type_por_ruta(f.path().to_str().unwrap_or("index.html"));
        let resp = tiny_http::Response::from_data(f.contents().to_vec()).with_header(
            tiny_http::Header::from_bytes("Content-Type", mime).unwrap(),
        );
        let _ = req.respond(resp);
    } else {
        let _ = req.respond(tiny_http::Response::from_string("Not Found").with_status_code(404));
    }
}

fn ejecutar_servidor_web(
    server: tiny_http::Server,
    db_path: PathBuf,
    stop_flag: Option<Arc<AtomicBool>>,
) {
    loop {
        if let Some(ref flag) = stop_flag {
            if flag.load(Ordering::Relaxed) {
                break;
            }
        }

        let req_opt = match server.recv_timeout(Duration::from_millis(350)) {
            Ok(r) => r,
            Err(_) => continue,
        };

        if let Some(req) = req_opt {
            let db_clone = db_path.clone();
            std::thread::spawn(move || {
                manejar_peticion_web(req, &db_clone);
            });
        }
    }
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
fn abrir_carpeta_datos(app: tauri::AppHandle) -> Result<String, String> {
    let dir = resolver_carpeta_datos_tauri(&app)?;
    let path_str = dir.to_string_lossy().to_string();

    #[cfg(target_os = "linux")]
    {
        let status = std::process::Command::new("xdg-open")
            .env_remove("LD_LIBRARY_PATH")
            .env_remove("APPIMAGE")
            .env_remove("APPDIR")
            .arg(&path_str)
            .spawn();

        if status.is_ok() {
            return Ok(path_str);
        }
    }

    app.opener()
        .open_path(&path_str, None::<&str>)
        .map_err(|e| format!("No se pudo abrir el explorador de archivos: {}", e))?;

    Ok(path_str)
}

#[tauri::command]
fn escribir_archivo_binario(path: String, bytes: Vec<u8>) -> Result<(), String> {
    std::fs::write(&path, bytes).map_err(|e| format!("No se pudo guardar el archivo: {}", e))
}

#[tauri::command]
fn leer_db_archivo(app: tauri::AppHandle) -> Result<String, String> {
    let dir = resolver_carpeta_datos_tauri(&app)?;
    let db_path = dir.join("evmim_db.json");
    Ok(leer_archivo_db(&db_path))
}

#[tauri::command]
fn guardar_db_archivo(app: tauri::AppHandle, json: String) -> Result<(), String> {
    let dir = resolver_carpeta_datos_tauri(&app)?;
    let db_path = dir.join("evmim_db.json");
    escribir_archivo_db(&db_path, &json)
}

#[tauri::command]
fn iniciar_servidor_web(
    app: tauri::AppHandle,
    port: Option<u16>,
    lan: Option<bool>,
) -> Result<String, String> {
    let mut state = WEB_SERVER_STATE.lock().unwrap();
    if let Some(ref active) = *state {
        return Ok(active.url.clone());
    }

    let p = port.unwrap_or(4173);
    let host = if lan.unwrap_or(false) { "0.0.0.0" } else { "127.0.0.1" };
    let bind_addr = format!("{}:{}", host, p);
    let server = tiny_http::Server::http(&bind_addr)
        .map_err(|e| format!("No se pudo iniciar el servidor en {}: {}", bind_addr, e))?;

    let dir = resolver_carpeta_datos_tauri(&app)?;
    let db_path = dir.join("evmim_db.json");
    let stop_flag = Arc::new(AtomicBool::new(false));
    let flag_clone = stop_flag.clone();
    let db_clone = db_path.clone();

    std::thread::spawn(move || {
        ejecutar_servidor_web(server, db_clone, Some(flag_clone));
    });

    // También escuchar en IPv6 ::1 por si el túnel SSH resuelve localhost a ::1
    if !lan.unwrap_or(false) {
        if let Ok(server_v6) = tiny_http::Server::http(&format!("[::1]:{}", p)) {
            let flag_v6 = stop_flag.clone();
            let db_v6 = db_path.clone();
            std::thread::spawn(move || {
                ejecutar_servidor_web(server_v6, db_v6, Some(flag_v6));
            });
        }
    }

    let url = format!("http://127.0.0.1:{}", p);
    *state = Some(WebServerHandle {
        stop_flag,
        url: url.clone(),
    });
    Ok(url)
}

#[tauri::command]
fn detener_servidor_web() -> Result<(), String> {
    let mut state = WEB_SERVER_STATE.lock().unwrap();
    if let Some(active) = state.take() {
        active.stop_flag.store(true, Ordering::Relaxed);
    }
    Ok(())
}

#[tauri::command]
fn estado_servidor_web() -> Result<Option<String>, String> {
    let state = WEB_SERVER_STATE.lock().unwrap();
    Ok(state.as_ref().map(|h| h.url.clone()))
}

// ========================================================================
// SISTEMA DE COMPROBACIÓN Y ACTUALIZACIÓN AUTOMÁTICA (GITHUB RELEASES)
// ========================================================================

const GITHUB_REPO: &str = "ISSACS-jul/EvMIM";

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct UpdateInfo {
    disponible: bool,
    version_actual: String,
    version_nueva: String,
    notas: String,
    url_descarga: String,
    sha256_esperado: Option<String>,
    nombre_asset: String,
    tamano_bytes: u64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct UpdateProgress {
    porcentaje: u8,
    descargados: u64,
    total: u64,
}

fn version_actual_str() -> String {
    let raw = env!("CARGO_PKG_VERSION");
    let clean = raw.trim().trim_start_matches(['v', 'V']);
    format!("v{}", clean)
}

fn parse_semver(v: &str) -> (u64, u64, u64) {
    let clean = v.trim().trim_start_matches(['v', 'V']);
    let base = clean.split('-').next().unwrap_or(clean);
    let mut parts = base.split('.');
    let major = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    let minor = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    let patch = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    (major, minor, patch)
}

#[tauri::command]
fn obtener_version_actual() -> String {
    version_actual_str()
}

#[tauri::command]
async fn comprobar_actualizacion() -> Result<UpdateInfo, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let actual = version_actual_str();
        let url = format!("https://api.github.com/repos/{}/releases/latest", GITHUB_REPO);

        let resp = ureq::get(&url)
            .set("User-Agent", "EvMIM-Updater")
            .set("Accept", "application/vnd.github+json")
            .timeout(Duration::from_secs(12))
            .call()
            .map_err(|e| format!("No se pudo consultar GitHub Releases: {}", e))?;

        let json: serde_json::Value = resp
            .into_json()
            .map_err(|e| format!("Respuesta inválida de GitHub: {}", e))?;

        let tag_name = json["tag_name"]
            .as_str()
            .unwrap_or("")
            .trim()
            .to_string();

        if tag_name.is_empty() {
            return Err("No se encontró etiqueta de versión en la última Release.".to_string());
        }

        let notas = json["body"].as_str().unwrap_or("").to_string();
        let target_asset_name = if cfg!(target_os = "windows") {
            "EvMIM.exe"
        } else {
            "EvMIM.AppImage"
        };

        let mut url_descarga = String::new();
        let mut sha256_esperado: Option<String> = None;
        let mut tamano_bytes: u64 = 0;

        if let Some(assets) = json["assets"].as_array() {
            for asset in assets {
                let name = asset["name"].as_str().unwrap_or("");
                if name.eq_ignore_ascii_case(target_asset_name) {
                    url_descarga = asset["browser_download_url"]
                        .as_str()
                        .unwrap_or("")
                        .to_string();
                    tamano_bytes = asset["size"].as_u64().unwrap_or(0);
                    if let Some(digest) = asset["digest"].as_str() {
                        sha256_esperado = Some(digest.trim_start_matches("sha256:").to_string());
                    }
                    break;
                }
            }
        }

        let disponible =
            parse_semver(&tag_name) > parse_semver(&actual) && !url_descarga.is_empty();

        Ok(UpdateInfo {
            disponible,
            version_actual: actual,
            version_nueva: tag_name,
            notas,
            url_descarga,
            sha256_esperado,
            nombre_asset: target_asset_name.to_string(),
            tamano_bytes,
        })
    })
    .await
    .map_err(|e| format!("Error interno al comprobar actualización: {}", e))?
}

#[tauri::command]
async fn instalar_actualizacion(
    app: tauri::AppHandle,
    url_descarga: String,
    sha256_esperado: Option<String>,
) -> Result<(), String> {
    let app_clone = app.clone();
    let target_path = tauri::async_runtime::spawn_blocking(move || -> Result<PathBuf, String> {
        let resp = ureq::get(&url_descarga)
            .set("User-Agent", "EvMIM-Updater")
            .timeout(Duration::from_secs(300))
            .call()
            .map_err(|e| format!("Error al descargar actualización: {}", e))?;

        let total = resp
            .header("Content-Length")
            .and_then(|s| s.parse::<u64>().ok())
            .unwrap_or(0);

        let mut reader = resp.into_reader();
        let mut bytes: Vec<u8> = if total > 0 {
            Vec::with_capacity(total as usize)
        } else {
            Vec::new()
        };

        let mut buf = [0u8; 32768];
        let mut descargados: u64 = 0;
        let mut ultimo_pct: u8 = 255;

        loop {
            let n = reader
                .read(&mut buf)
                .map_err(|e| format!("Error leyendo descarga: {}", e))?;
            if n == 0 {
                break;
            }
            bytes.extend_from_slice(&buf[..n]);
            descargados += n as u64;

            let pct = if total > 0 {
                ((descargados * 100) / total).min(100) as u8
            } else {
                0
            };

            if pct != ultimo_pct {
                ultimo_pct = pct;
                let _ = app_clone.emit(
                    "update-progress",
                    UpdateProgress {
                        porcentaje: pct,
                        descargados,
                        total,
                    },
                );
            }
        }

        // Verificar integridad SHA-256 si GitHub proporcionó el digest
        if let Some(expected) = sha256_esperado {
            let clean_expected = expected.trim().trim_start_matches("sha256:").to_lowercase();
            if !clean_expected.is_empty() {
                let mut hasher = Sha256::new();
                hasher.update(&bytes);
                let hash_hex: String = hasher
                    .finalize()
                    .iter()
                    .map(|b| format!("{:02x}", b))
                    .collect();
                if hash_hex != clean_expected {
                    return Err(
                        "La verificación SHA-256 del archivo descargado falló. Actualización cancelada."
                            .to_string(),
                    );
                }
            }
        }

        #[cfg(target_os = "linux")]
        {
            let appimage_env = std::env::var("APPIMAGE").map_err(|_| {
                "La actualización automática en Linux solo aplica cuando ejecutas el archivo .AppImage."
                    .to_string()
            })?;
            let actual_path = PathBuf::from(appimage_env);
            let tmp_path = actual_path.with_extension("AppImage.new");

            std::fs::write(&tmp_path, &bytes)
                .map_err(|e| format!("No se pudo escribir el nuevo AppImage: {}", e))?;

            {
                use std::os::unix::fs::PermissionsExt;
                let perms = std::fs::Permissions::from_mode(0o755);
                std::fs::set_permissions(&tmp_path, perms)
                    .map_err(|e| format!("No se pudieron asignar permisos de ejecución: {}", e))?;
            }

            std::fs::rename(&tmp_path, &actual_path)
                .map_err(|e| format!("No se pudo reemplazar el AppImage actual: {}", e))?;

            return Ok(actual_path);
        }

        #[cfg(target_os = "windows")]
        {
            let actual_path = std::env::current_exe()
                .map_err(|e| format!("No se pudo ubicar el ejecutable actual: {}", e))?;
            let old_path = actual_path.with_extension("exe.old");
            let new_path = actual_path.with_extension("exe.new");

            let _ = std::fs::remove_file(&old_path);
            std::fs::write(&new_path, &bytes)
                .map_err(|e| format!("No se pudo escribir la nueva versión: {}", e))?;

            std::fs::rename(&actual_path, &old_path)
                .map_err(|e| format!("No se pudo preparar el reemplazo del ejecutable: {}", e))?;

            if let Err(e) = std::fs::rename(&new_path, &actual_path) {
                let _ = std::fs::rename(&old_path, &actual_path);
                return Err(format!("No se pudo activar la nueva versión: {}", e));
            }

            return Ok(actual_path);
        }

        #[cfg(not(any(target_os = "linux", target_os = "windows")))]
        {
            Err("Actualización automática no soportada en esta plataforma.".to_string())
        }
    })
    .await
    .map_err(|e| format!("Error interno al instalar actualización: {}", e))??;

    // Relanzar la nueva versión y cerrar la instancia actual
    std::process::Command::new(&target_path)
        .spawn()
        .map_err(|e| format!("Actualizado, pero no se pudo reiniciar automáticamente: {}", e))?;

    app.exit(0);
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Limpiar ejecutable .old residual de una actualización previa en Windows
    if let Ok(exe) = std::env::current_exe() {
        let old = exe.with_extension("exe.old");
        if old.exists() {
            let _ = std::fs::remove_file(old);
        }
    }
    let args: Vec<String> = std::env::args().collect();
    if args.iter().any(|a| a == "--web" || a == "--server") {
        let mut port: u16 = 4173;
        let mut lan = false;
        for i in 0..args.len() {
            if (args[i] == "--port" || args[i] == "-p") && i + 1 < args.len() {
                if let Ok(p) = args[i + 1].parse::<u16>() {
                    port = p;
                }
            }
            if args[i] == "--lan" {
                lan = true;
            }
        }

        let host = if lan { "0.0.0.0" } else { "127.0.0.1" };
        let bind_addr = format!("{}:{}", host, port);

        let dir = match resolver_carpeta_datos_sistema() {
            Ok(d) => d,
            Err(e) => {
                eprintln!("Error al resolver carpeta de datos: {}", e);
                std::process::exit(1);
            }
        };
        let db_path = dir.join("evmim_db.json");

        let server = match tiny_http::Server::http(&bind_addr) {
            Ok(s) => s,
            Err(e) => {
                eprintln!("Error al iniciar servidor web en {}: {}", bind_addr, e);
                std::process::exit(1);
            }
        };

        println!("EvMIM Web: http://127.0.0.1:{}  (Ctrl+C para salir)", port);

        // También escuchar en IPv6 ::1 por si el túnel SSH usa localhost -> ::1
        if !lan {
            if let Ok(server_v6) = tiny_http::Server::http(&format!("[::1]:{}", port)) {
                let db_v6 = db_path.clone();
                std::thread::spawn(move || {
                    ejecutar_servidor_web(server_v6, db_v6, None);
                });
            }
        }

        ejecutar_servidor_web(server, db_path, None);
        return;
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            abrir_carpeta_datos,
            escribir_archivo_binario,
            leer_db_archivo,
            guardar_db_archivo,
            iniciar_servidor_web,
            detener_servidor_web,
            estado_servidor_web,
            obtener_version_actual,
            comprobar_actualizacion,
            instalar_actualizacion
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
