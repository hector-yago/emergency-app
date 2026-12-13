# Publicación (iPhone / Android sin tienda)

- **Solo se publica la web compilada** en la rama `gh-pages` del repositorio (GitHub Pages, repo público). El código fuente, `docs/`, `CLAUDE.md` y el `.docx` personal **no se suben** (decisión del usuario); `main` conserva solo el README inicial.
- Se publica con `publicar-web.ps1` (compila con `--base-href /<repo>/`, sube con identidad noreply, sin tu correo). `-SoloCompilar` solo compila.
- git usa `http.sslBackend=schannel` (almacén de Windows); nunca desactivar la verificación SSL.
- `publicar-web.ps1` ejecuta `npm audit` (alto/crítico) y un escáner de secretos (gitleaks si está instalado; si no, patrones básicos) antes de publicar. Sin CI mientras el código fuente no se suba; si se sube, añadir workflow con ambos controles.
- Los datos del móvil son independientes de los del PC (otro origen): se pasan con la copia JSON.
