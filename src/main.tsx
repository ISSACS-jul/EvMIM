import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { inicializarTemaYEscala } from './services/theme'
import { inicializarMantenerParaEliminar } from './utils/mantenerParaEliminar'
import { DatabaseService } from './services/db'

async function bootstrap() {
  await DatabaseService.inicializarAlmacenamiento();
  inicializarTemaYEscala();
  inicializarMantenerParaEliminar();

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}

void bootstrap().catch((error: unknown) => {
  console.error('Error al iniciar la aplicación:', error);
});
