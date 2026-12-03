window.consultasDefensa = [
  {
    "id": "Q01",
    "titulo": "Volumen total de eventos por activo",
    "sql": "SELECT host, total FROM actividad_host ORDER BY total DESC;"
  },
  {
    "id": "Q02",
    "titulo": "Distribución de la severidad por clase de evento",
    "sql": "SELECT tipo_evento, severidad, total FROM alertas_tipo ORDER BY tipo_evento, total DESC;"
  },
  {
    "id": "Q03",
    "titulo": "Usuarios con mayor número de autenticaciones fallidas",
    "sql": "SELECT usuario, fallos FROM fallos_usuario ORDER BY fallos DESC, usuario LIMIT 10;"
  },
  {
    "id": "Q04",
    "titulo": "Participación porcentual de cada origen en los bloqueos",
    "sql": "SELECT ip_origen, bloqueos, round(100.0*bloqueos/sum(bloqueos) OVER (),2) AS porcentaje FROM origenes_bloqueados ORDER BY bloqueos DESC;"
  },
  {
    "id": "Q05",
    "titulo": "Activos por encima del volumen medio",
    "sql": "SELECT host, total FROM actividad_host WHERE total > (SELECT avg(total) FROM actividad_host);"
  },
  {
    "id": "Q06",
    "titulo": "Proporción de severidad alta por minuto",
    "sql": "WITH minutos AS (SELECT inicio, sum(total) AS eventos, sum(IF(severidad='alta',total,0)) AS altos FROM resumen_minuto GROUP BY inicio)\nSELECT inicio, eventos, round(100.0*altos/eventos,2) AS porcentaje_alto FROM minutos ORDER BY inicio;"
  },
  {
    "id": "Q07",
    "titulo": "Variación minuto a minuto del volumen",
    "sql": "WITH serie AS (SELECT inicio,sum(total) AS eventos FROM resumen_minuto GROUP BY inicio)\nSELECT inicio,eventos,eventos-lag(eventos) OVER (ORDER BY inicio) AS variacion FROM serie ORDER BY inicio;"
  },
  {
    "id": "Q08",
    "titulo": "Concentración de actividad por área",
    "sql": "SELECT area,sum(total) AS eventos,sum(impacto_total) AS impacto FROM actividad_host GROUP BY area;"
  },
  {
    "id": "Q09",
    "titulo": "Posición relativa de cada usuario con fallos",
    "sql": "SELECT usuario,fallos,dense_rank() OVER (ORDER BY fallos DESC) AS posicion FROM fallos_usuario ORDER BY posicion,usuario;"
  },
  {
    "id": "Q10",
    "titulo": "Contraste de dos agregados Gold sobre el mismo universo de eventos",
    "sql": "WITH activos AS (SELECT sum(total) AS n FROM actividad_host), tipos AS (SELECT sum(total) AS n FROM alertas_tipo)\nSELECT activos.n AS por_activo,tipos.n AS por_tipo,activos.n-tipos.n AS diferencia FROM activos CROSS JOIN tipos;"
  }
];
