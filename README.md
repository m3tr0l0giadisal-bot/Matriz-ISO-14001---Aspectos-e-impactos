# Matriz ISO 14001 - Aspectos e impactos ambientales

App HTML estatica para visualizar la matriz de aspectos e impactos ambientales de PVM/PSL con el mismo formato visual del dashboard de gestion metrologica.

## Publicacion en GitHub Pages

La app queda publicada desde la rama `main` con GitHub Actions.

URL esperada:

```text
https://m3tr0l0giadisal-bot.github.io/Matriz-ISO-14001---Aspectos-e-impactos/
```

## Archivos principales

- `index.html`: entrada de la app.
- `styles.css`: estilos del dashboard.
- `app.js`: filtros, indicadores, graficos y exportacion CSV.
- `data/matriz-ambiental.json`: datos procesados.
- `data/matriz-ambiental.js`: datos consumidos por el HTML.
- `data/anexos-ambiental.json`: datos de referencia de los anexos.
- `data/anexos-ambiental.js`: anexos consumidos por las pestanas de referencia.
- `fuentes/Matriz de Aspectos e impactos ambientales PVM PSL 1.xlsx`: copia del archivo fuente.

## Criterio de carga

Se uso la hoja `Matriz de impacto ambiental`. Se excluyeron las filas finales de escala/leyenda de ponderacion, dejando 49 registros reales.
