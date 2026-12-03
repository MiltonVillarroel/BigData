-- Q01. Volumen total de eventos por activo.
SELECT host, total FROM actividad_host ORDER BY total DESC;
-- Q02. Distribución de la severidad por clase de evento.
SELECT tipo_evento, severidad, total FROM alertas_tipo ORDER BY tipo_evento, total DESC;
-- Q03. Usuarios con mayor número de autenticaciones fallidas.
SELECT usuario, fallos FROM fallos_usuario ORDER BY fallos DESC, usuario LIMIT 10;
-- Q04. Participación porcentual de cada origen en los bloqueos.
SELECT ip_origen, bloqueos, round(100.0*bloqueos/sum(bloqueos) OVER (),2) AS porcentaje FROM origenes_bloqueados ORDER BY bloqueos DESC;
-- Q05. Activos por encima del volumen medio.
SELECT host, total FROM actividad_host WHERE total > (SELECT avg(total) FROM actividad_host);
-- Q06. Proporción de severidad alta por minuto.
WITH minutos AS (SELECT inicio, sum(total) AS eventos, sum(IF(severidad='alta',total,0)) AS altos FROM resumen_minuto GROUP BY inicio)
SELECT inicio, eventos, round(100.0*altos/eventos,2) AS porcentaje_alto FROM minutos ORDER BY inicio;
-- Q07. Variación minuto a minuto del volumen.
WITH serie AS (SELECT inicio,sum(total) AS eventos FROM resumen_minuto GROUP BY inicio)
SELECT inicio,eventos,eventos-lag(eventos) OVER (ORDER BY inicio) AS variacion FROM serie ORDER BY inicio;
-- Q08. Concentración de actividad por área.
SELECT area,sum(total) AS eventos,sum(impacto_total) AS impacto FROM actividad_host GROUP BY area;
-- Q09. Posición relativa de cada usuario con fallos.
SELECT usuario,fallos,dense_rank() OVER (ORDER BY fallos DESC) AS posicion FROM fallos_usuario ORDER BY posicion,usuario;
-- Q10. Contraste de dos agregados Gold sobre el mismo universo de eventos.
WITH activos AS (SELECT sum(total) AS n FROM actividad_host), tipos AS (SELECT sum(total) AS n FROM alertas_tipo)
SELECT activos.n AS por_activo,tipos.n AS por_tipo,activos.n-tipos.n AS diferencia FROM activos CROSS JOIN tipos;
