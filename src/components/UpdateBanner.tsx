import React from 'react';

export interface UpdateInfo {
  disponible: boolean;
  versionActual: string;
  versionNueva: string;
  notas: string;
  urlDescarga: string;
  sha256Esperado: string | null;
  nombreAsset: string;
  tamanoBytes: number;
}

export const UpdateBanner: React.FC<{ info: UpdateInfo | null }> = ({ info }) => {
  if (!info) return null;
  const tb = info.tamanoBytes > 0 ? `${(info.tamanoBytes / (1024 * 1024)).toFixed(1)} MB` : '';

  return (
    <div className="banner">
      <div>
        <h4>{info.versionNueva}</h4>
        <p>Actual: {info.versionActual} {tb ? `· ${tb}` : ''}</p>
      </div>
    </div>
  );
};