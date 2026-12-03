(function () {
  "use strict";
  const repo = "https://github.com/MiltonVillarroel/BigData";
  const origin = repo + "/blob/main/";
  const localFiles = window.location.protocol === "file:";
  const local = "http://127.0.0.1:18088";
  const h = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
  const url = (href, label, className = "") =>
    `<a${className ? ` class="${h(className)}"` : ""} href="${h(href)}" target="_blank" rel="noopener">${h(label)} <span aria-hidden="true">↗</span></a>`;
  const file = (path, label = path) => url(origin + path, label);
  const guide = (className = "") => url(localFiles ? "../MANUAL.md" : origin + "MANUAL.md", "Guía de implementación", className);
  const privateFile = (name, label) => localFiles ? url("../../Accesos-privados/" + name, label) : h(label);
  const code = (label, text) => `<figure class="terminal"><div class="terminal-head"><strong>${h(label)}</strong><button class="button button-outline copy" type="button" data-copy aria-label="${h("Copiar " + label)}">Copiar</button></div><pre tabindex="0"><code>${h(text.trim())}</code></pre></figure>`;
  const panel = (title, body) => `<div class="panel"><h3>${title}</h3>${body}</div>`;
  const explain = (asked, proof) => `<div class="grid">${panel("Requisito de la consigna", `<p>${asked}</p>`)}${panel("Evidencia de la demostración", `<p>${proof}</p>`)}</div>`;
  const callout = (title, body) => `<div class="callout"><strong>${title}</strong><p>${body}</p></div>`;
  const details = (title, body, open = false) => `<details class="disclosure"${open ? " open" : ""}><summary>${title}</summary><div class="detail-body">${body}</div></details>`;
  const check = (key, label) => `<input type="checkbox" data-check="${key}" aria-label="${h(label)}">`;
  const checkbar = items => `<div class="checkbar" aria-label="Verificación de entregables">${items.map(([id, title]) => `<label>${check(id, `${id} ${title}`)} ${h(title)}</label>`).join("")}</div>`;
  const grid = (headers, rows, cls="") => `<div class="table-wrap"><table${cls ? ` class="${cls}"` : ""}><thead><tr>${headers.map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const vm = [
    { n: 1, nombre: "Milton", ciudad: "Central US", zona: 1, ip: "10.100.0.1", login: "UbuntuServerMilton@13.89.121.209" },
    { n: 2, nombre: "Ronaldo", ciudad: "Chile Central", zona: 1, ip: "10.100.0.2", login: "UbuntuServerRonaldo@68.211.165.209" },
    { n: 3, nombre: "Alejandro", ciudad: "Mexico Central", zona: 2, ip: "10.100.0.3", login: "UbuntuServerAlejandro@158.23.162.100" },
  ];
  const totalSql = `SELECT
  (SELECT count(*) FROM iceberg.seguridad.silver_eventos) AS silver,
  (SELECT sum(total) FROM iceberg.seguridad.actividad_host) AS gold_activos,
  (SELECT sum(total) FROM iceberg.seguridad.resumen_minuto) AS gold_ventanas;`;
  const dashboardNames = [
    "Actividad por activo", "Evolución de eventos por minuto",
    "Autenticaciones fallidas", "Bloqueos por origen",
  ];
  const dashboard = (i, style="") => url(`${local}/superset/dashboard/seguridad-${i + 1}/`, dashboardNames[i], style);
  const tunnel = (ports) => {
    const fwd = ports.map(p => `-L 127.0.0.1:${p}:10.100.0.1:${p}`).join(" ");
    return `ssh -N -o ExitOnForwardFailure=yes ${fwd} ${vm[0].login}`;
  };
  const bootDir = "cd /opt/lake-seguridad";
  const vm1Dir = "cd /opt/lake-seguridad/vm1";
  const ent = [
    ["01", "Arquitectura y diagramas", "Diagrama físico de tres VM y flujo desde Kafka hasta Superset.", "infra"],
    ["02", "Tres archivos Docker Compose", "Un Compose por VM y sus configuraciones asociadas.", "infra"],
    ["03", "Scripts de instalación, configuración y verificación", "Scripts versionados y estado de los servicios en cada VM.", "infra"],
    ["04", "Productores, consumidores y generador Python", "Generación JSON, publicación en Kafka y lectura de la muestra.", "python"],
    ["05", "Aplicaciones Spark y Structured Streaming", "SparkPi sobre YARN y servicio continuo spark-live.", "spark"],
    ["06", "Evidencias de Bronze, Silver y Gold", "Origen, transformación y reconciliación de conteos.", "lakehouse"],
    ["07", "Tablas Parquet e Iceberg", "Formato Parquet con Snappy y catálogo Iceberg consultable.", "lakehouse"],
    ["08", "Diez consultas SQL analíticas documentadas", "Diez consultas sobre Gold con su propósito visible.", "sql"],
    ["09", "Cuatro tableros funcionales", "Cuatro visualizaciones de Superset con datos de Trino.", "superset"],
    ["10", "Informe de pruebas, rendimiento y recursos", "Resultados de YARN, tiempos y CPU, memoria y disco por nodo.", "entrega"],
    ["11", "Manual de instalación y despliegue", "Secuencia documentada desde las VM hasta Superset.", "entrega"],
    ["12", "Repositorio organizado del proyecto", "Código, Compose y evidencias versionados en GitHub.", "entrega"],
    ["13", "Demostración funcional y defensa técnica", "Un lote nuevo llega al tablero en una consulta automática.", "directo"],
  ];
  const req = [
    ["01", "Infraestructura distribuida", "Tres Ubuntu Server interconectadas con Docker y Compose.", "infra"],
    ["02", "Integración tecnológica", "Hadoop, Kafka, Spark, MinIO, Iceberg, Hive Metastore, Trino y Superset.", "lakehouse"],
    ["03", "Dominio de aplicación", "Ciberseguridad con datos sintéticos.", "python"],
    ["04", "Arquitectura por nodo", "Coordinación en VM1 y nodos de trabajo distribuidos.", "infra"],
    ["05", "Bronze", "Eventos originales de Kafka y catálogos CSV y JSON.", "lakehouse"],
    ["06", "Silver", "Validación, nulos, deduplicación, tipos y JOIN de fuentes.", "lakehouse"],
    ["07", "Gold", "Cinco conjuntos de datos analíticos y trazabilidad con Bronze y Silver.", "lakehouse"],
    ["08", "Kafka KRaft", "Tres brokers, productores y consumidores Python.", "python"],
    ["09", "Procesamiento en tiempo real", "Mínimo 100.000 eventos, streaming y ventanas temporales.", "directo"],
    ["10", "Apache Spark", "ETL y al menos una aplicación sobre YARN.", "spark"],
    ["11", "Consultas SQL con Trino", "Diez consultas que abarcan JOIN, CTE, agregaciones, subconsultas y ventanas.", "sql"],
    ["12", "Dashboards de Superset", "Cuatro tableros con propósito y fuente de datos.", "superset"],
  ];
  const checklist = (prefix, rows) => grid(["Estado","ID","Solicitud y verificación","Sección"], rows.map(([n, title, summary, target]) => {
    const id = `${prefix}-${n}`;
    return [check(id, `${id} ${title}`), id, `<span class="req-mobile-id" aria-hidden="true">${id}</span><strong>${h(title)}</strong>${h(summary)}`, `<a href="#${target}">Ver sección</a>`];
  }), "requirements");
  const sqlBlocks = window.consultasDefensa
    .map((q, i) => details(`${h(q.id)} · ${h(q.titulo)}`, code(`consulta ${q.id}`, q.sql), i === 0))
    .join("");
  const pipeline = window.consultasDefensa.map(q => `-- ${q.id}. ${q.titulo}\n${q.sql}`).join("\n\n");

  window.defensa = [
    {
      id: "inicio", nav: "Inicio", title: "Defensa técnica de Big Data",
      html: `<div class="hero"><div><p class="eyebrow">Laboratorio en Azure</p><h1 aria-label="Defensa técnica de Big Data"><span>Defensa técnica</span><span>de Big Data</span></h1>
        <p class="lead">El proyecto procesa eventos de ciberseguridad en tres máquinas virtuales de Azure. Kafka recibe los registros, Spark los valida y agrupa, y Superset muestra los indicadores que consulta mediante Trino.</p>
        <p><strong>Datos simulados.</strong> Los registros representan inicios de sesión y validaciones MFA, cambios de permisos y accesos a recursos, conexiones de red permitidas o bloqueadas y alertas de actividad inusual. Los usuarios, los cinco equipos y las direcciones IP son ficticios.</p>
        <div class="hero-actions"><a class="button button-primary" href="#accesos">Preparar accesos <span aria-hidden="true">→</span></a>
        <a class="button button-outline" href="#requisitos">Lista de verificación</a>
        ${guide("button button-outline")}</div></div>
        <div class="hero-plan"><h3>Pasos antes de iniciar</h3><ol>
        <li>Abrir el túnel SSH de Superset y una sesión SSH por cada VM.</li>
        <li>Mantener abierto el tablero <strong>Actividad por activo</strong> para observar el cambio tras la publicación del lote.</li>
        <li>Marcar cada entregable al finalizar su demostración. El navegador guarda el avance.</li>
        </ol></div></div>
        <div class="proof-strip" aria-label="Resultados de la prueba registrada">
        <div><strong>3</strong><span>máquinas virtuales conectadas</span></div>
        <div><strong>100.090</strong><span>eventos tras la prueba registrada</span></div>
        <div><strong>≈26 s</strong><span>hasta observar el lote nuevo en el tablero</span></div></div>
        <p class="source">Prueba registrada el 3 de diciembre de 2026. ${file("docs/FLUJO-TIEMPO-REAL.md", "Informe y evidencias")}.</p>`,
    },
    {
      id: "requisitos", nav: "Lista de verificación", title: "Lista de verificación de la defensa", lead: "La lista reúne los 13 entregables del apartado 6 de la consigna. Cada casilla registra la demostración de un entregable.",
      html: `${checklist("ENT", ent)}
        <div class="section-block">${details("Matriz de los 12 requisitos técnicos", `<p>La matriz técnica registra el avance de sus 12 requisitos. El indicador superior registra el avance de los 13 entregables.</p>${checklist("REQ", req)}`)}</div>
        <p class="source">${localFiles ? url("../../proyecto%20Bigdata.pdf", "Consigna del proyecto (PDF)") + " · " : ""}${file("docs/ALCANCE.md", "Alcance del proyecto")}.</p>`,
    },
    {
      id: "accesos", nav: "Puertos y accesos", title: "Puertos y accesos de las tres VM", lead: "Milton aloja Superset, el coordinador de Trino y MinIO. El túnel SSH a Milton permite acceder a los cuatro tableros y a SQL Lab desde el equipo local.",
      html: `<h3>Configuración de PuTTY</h3>
        <ol class="step-list">
          <li>En <strong>Session</strong>, configurar <strong>Host Name</strong> con <code>${vm[0].login.split("@")[1]}</code>, <strong>Port</strong> con <code>22</code> y <strong>Connection type</strong> con <strong>SSH</strong>. El usuario SSH es <code>${vm[0].login.split("@")[0]}</code>.</li>
          <li>En <strong>Connection → SSH → Tunnels</strong>, seleccionar <strong>Local</strong> y <strong>Auto</strong>. Ingresar <strong>Source port</strong> y <strong>Destination</strong> según la tabla. Seleccionar <strong>Add</strong> por cada servicio requerido.</li>
          <li>Volver a <strong>Session</strong>, guardar la configuración, seleccionar <strong>Open</strong> e iniciar sesión. Mantener PuTTY abierto durante la consulta de los servicios. Para agregar un puerto a una sesión activa, acceder a <strong>Change Settings → Connection → SSH → Tunnels</strong> y seleccionar <strong>Apply</strong>.</li>
        </ol>
        <div class="section-block">${grid(["Source port local","Destination en Milton","Enlace y uso","Usuario","Contraseña"], [
          ["<code>18088</code>","<code>10.100.0.1:18088</code>", `${url(`${local}/sqllab/`, "SQL Lab")}<br>${dashboard(0)}`, "<code>admin</code>", privateFile("Superset.md", "Ficha privada de Superset")],
          ["<code>18080</code>","<code>10.100.0.1:18080</code>", url("http://127.0.0.1:18080/ui/", "Trino UI · monitor"), "<code>admin</code>", "<strong>Campo en blanco</strong>"],
          ["<code>9001</code>","<code>172.18.0.14:9001</code>", url("http://127.0.0.1:9001/", "MinIO · consola web"), "<code>admin</code>", privateFile("MinIO.md", "Ficha privada de MinIO")],
          ["<code>19000</code>","<code>10.100.0.1:19000</code>", url("http://127.0.0.1:19000/minio/health/live", "MinIO · prueba de salud"), "—", "—"],
        ])}</div>
        <p><strong>Destination</strong> se escribe en formato <code>IP:puerto</code>. El navegador del equipo local utiliza <code>http://127.0.0.1:puerto/</code>. Desde las VM, WireGuard permite llegar a los puertos de servicio publicados en <code>10.100.0.1</code>.</p>
        <div class="link-list">${dashboardNames.map((_, i) => dashboard(i)).join("")}</div>
        <p>Superset utiliza la cuenta <code>admin</code>. La contraseña consta en la ${privateFile("Superset.md", "ficha privada de Superset")}.</p>
        <div class="section-block"><h3>Puertos por máquina</h3>
          ${grid(["VM","IP pública para SSH · TCP 22","IP privada en WireGuard","Servicios publicados en WireGuard · TCP"], vm.map(x => [
            `VM${x.n} · ${x.nombre}`, `<code>${x.login.split("@")[1]}</code>`, `<code>${x.ip}</code>`,
            x.n === 1 ? "18088 Superset · 18080 Trino · 19000 API de MinIO · 29092 Kafka" : "29092 Kafka",
          ]))}
          <p>Las tres VM usan <code>UDP 51820</code> para WireGuard y <code>TCP 29092</code> para Kafka. El productor de la defensa se ejecuta en la terminal de Milton y usa <code>10.100.0.1:29092</code>.</p>
        </div>
        ${details("Puertos internos del clúster", `<p>Estos puertos corresponden a la malla privada o a la red de los contenedores. Para la defensa se verifican desde SSH.</p>${grid(["VM","Servicio","Puertos"], [
          ["Milton","Docker Swarm · coordinación","TCP 2377 hacia Milton"],
          ["Las tres VM","Docker Swarm y red overlay","TCP/UDP 7946 y UDP 4789"],
          ["Las tres VM","Kafka · tráfico interno y controlador KRaft","TCP 9092 y 9093"],
          ["Las tres VM","Trino · coordinador y trabajadores","TCP 8080; la entrada de Milton se publica como 18080"],
          ["Milton","Superset, MinIO, Hive Metastore y PostgreSQL","TCP 8088, 9000 (API), 9001 (consola interna), 9083 y 5432"],
          ["Milton","HDFS NameNode","TCP 8020 para HDFS"],
        ])}<p>HDFS, YARN y Spark se comprueban con los <a href="#infra">comandos por VM</a> y las <a href="#spark">pruebas de Spark</a>. El acceso web a la consola de MinIO usa el reenvío SSH de la tabla. Los trabajadores de Trino se mantienen en la red de Docker.</p>`)}
        ${details("Verificación del túnel a Superset", `<p>Con el túnel abierto, la prueba de PowerShell devuelve <code>OK</code>. Si el enlace falla, verificar la conexión de PuTTY y la presencia del puerto <code>18088</code> en <strong>Forwarded ports</strong>.</p>${code("comprobar el túnel a Superset", "(Invoke-WebRequest http://127.0.0.1:18088/health).Content")}`)}
        ${details("Acceso a la consola de MinIO", `<p>MinIO redirige la raíz de la API al puerto <code>9001</code>. Agregar el túnel de la consola en la sesión de Milton y abrir ${url("http://127.0.0.1:9001/", "MinIO Console")} directamente. En una sesión activa, el puerto se agrega en <strong>Change Settings → Connection → SSH → Tunnels</strong> y se confirma con <strong>Apply</strong>.</p><p>La cuenta para la defensa es <code>admin</code>. La ${privateFile("MinIO.md", "ficha privada de MinIO")} contiene la contraseña. La cuenta permite consultar los objetos del proyecto en <strong>Buckets → seguridad</strong>. La IP indicada corresponde al contenedor en ejecución. Si se recrea el contenedor, verificar la dirección del puente Docker desde la sesión SSH de Milton.</p>${code("comprobar la dirección de MinIO desde Milton", 'cd /opt/lake-seguridad/vm1\npid=$(sudo docker inspect -f \'{{.State.Pid}}\' "$(sudo docker compose ps -q minio)")\nsudo nsenter -t "$pid" -n ip -br -4 addr')}${code("abrir solo la consola de MinIO desde PowerShell", `ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:9001:172.18.0.14:9001 ${vm[0].login}`)}`)}
        ${details("Túneles SSH desde PowerShell", `<p>OpenSSH establece el túnel desde el equipo local. Cada comando corresponde a los servicios indicados.</p>${code("solo Superset", tunnel([18088]))}${code("Superset, Trino y API de MinIO", tunnel([18088,18080,19000]))}${code("solo Trino y API de MinIO si Superset ya está abierto", tunnel([18080,19000]))}`)}
        <div class="section-block"><h3>Sesiones SSH en terminales separadas</h3>
        ${vm.map(x => code(`SSH VM${x.n} · ${x.nombre}`, `ssh ${x.login}`)).join("")}</div>
        <p class="subtle">En el formulario de Trino, ingresar <code>admin</code> en <strong>Username</strong>, dejar <strong>Password</strong> en blanco y seleccionar <strong>Log in</strong>. Desde Trino UI se consultan los trabajadores y el historial de consultas. La prueba de salud de MinIO informa su estado mediante un código HTTP.</p>`,
    },
    {
      id: "infra", nav: "Tres VM y Compose", title: "Tres VM, un clúster distribuido", lead: "WireGuard proporciona la red privada y Docker Overlay conecta los servicios de los tres proyectos Compose.",
      html: `${explain("Arquitectura con diagramas, tres archivos Compose con configuraciones y scripts de verificación.", "Un coordinador con servicios centrales y dos trabajadores. Los tres nodos participan en HDFS, YARN y Kafka.")}
        <div class="section-block">${grid(["VM","Región Azure","WireGuard","Servicios"], vm.map(x => [
          `VM${x.n} · ${x.nombre}`, `${x.ciudad} / zona ${x.zona}`, `<code>${x.ip}/24</code>`,
          x.n === 1 ? "NameNode, DataNode, ResourceManager, NodeManager, Kafka, MinIO, PostgreSQL, Hive Metastore, Spark, Trino y Superset" : "DataNode, NodeManager, broker Kafka y trabajador Trino",
        ]))}</div>
        <div class="link-list">${file("docs/TOPOLOGIA-FISICA.md", "Diagrama físico")}${file("vm1/compose.yaml", "Compose VM1")}${file("vm2/compose.yaml", "Compose VM2")}${file("vm3/compose.yaml", "Compose VM3")}</div>
        <div class="section-block stack">${vm.map(x => details(`VM${x.n} · ${x.nombre}`, code(`verificación VM${x.n}`, `${bootDir}\nip -br -4 addr show wg0\n${x.n > 1 ? "ping -I wg0 -c 2 10.100.0.1\n" : ""}bash scripts/verificar-nodo.sh ${x.n}\ncd vm${x.n}\nsudo docker compose config -q && sha256sum compose.yaml`), x.n === 1)).join("")}</div>
        ${callout("Indicadores para la defensa", "En Milton, el verificador muestra tres DataNodes, tres NodeManagers, tres particiones Kafka con factor de réplica tres y un coordinador Trino con dos trabajadores. En cada trabajador aparecen sus cuatro contenedores.")}
        ${checkbar([["ENT-01","Arquitectura"],["ENT-02","Compose"],["ENT-03","Scripts"]])}`,
    },
    {
      id: "python", nav: "Python y simulación", title: "Generador, productor y consumidor", lead: "El ejemplo usa registros sintéticos de autenticación, control de acceso, red y alertas.",
      html: `${explain("Código Python de productores, consumidores y generador, y al menos 100.000 eventos sintéticos.", "Un evento JSON, la confirmación del productor y la lectura por el consumidor. Los usuarios, los cinco activos y las IP de ejemplo pertenecen a la simulación.")}
        <div class="grid section-block">
          ${panel("Productor en Milton", `<p>El productor genera UUID, marca UTC, usuario, host, acción y resultado. Serializa cada evento en JSON, usa el host como clave de Kafka y cuenta las confirmaciones por lote.</p>${code("productor Python, 30 eventos", `${bootDir}\n.venv/bin/python apps/productor_seguridad.py \\\n  --servidores 10.100.0.1:29092 --topic seguridad.eventos --cantidad 30`)}`)}
          ${panel("Consumidor en otra sesión SSH", `<p>El consumidor lee el tópico y valida los campos antes de mostrar un evento JSON por línea. Confirma su posición por lote. Con un grupo nuevo, la muestra puede contener eventos históricos.</p>${code("consumidor Python, muestra de 3", `${bootDir}\n.venv/bin/python apps/consumidor_seguridad.py \\\n  --servidores 10.100.0.1:29092 --topic seguridad.eventos \\\n  --grupo defensa-python --limite 3`)}`)}
        </div>
        <div class="section-block"><h3>Función de cada archivo Python</h3>
        ${grid(["Archivo","Qué hace"], [
          ["apps/productor_seguridad.py","Incluye el generador y publica JSON con confirmación en Kafka."],
          ["apps/consumidor_seguridad.py","Valida la estructura, imprime los registros y guarda el avance del grupo."],
          ["apps/catalogos.py","El script crea el bucket cuando hace falta y almacena activos.csv y severidades.json en Bronze."],
          ["apps/lakehouse.py","Procesa el histórico en lotes y respalda la primera prueba del proyecto."],
          ["apps/lakehouse_vivo.py","Mantiene la consulta de Kafka abierta, guarda Bronze, valida y deduplica Silver por UUID, recalcula cinco agregados Gold y conserva el punto de control."],
          ["apps/evidencia_flujo.py","Captura estados de Kafka, Bronze, Trino y Superset para comparar antes y después."],
          ["apps/validar.py","El script ejecuta las diez consultas, comprueba que los cuatro gráficos devuelven datos y guarda comprobantes en la VM."],
          ["superset/config.py","Carga la clave desde el entorno y configura la base de metadatos de Superset."],
          ["superset/tableros.py","Registra Trino, datasets, gráficos, descripciones y frecuencia de consulta de los cuatro tableros."],
        ].map(([path, desc]) => [file(path), desc]))}</div>
        <p class="source">${file("docs/SIMULACION.md", "Alcance de la simulación")}. Las IP sintéticas pertenecen a rangos de documentación y los registros representan actividad ficticia.</p>
        ${checkbar([["ENT-04","Código Python mostrado"]])}`,
    },
    {
      id: "spark", nav: "Spark y YARN", title: "SparkPi y Spark Structured Streaming", lead: "SparkPi demuestra la ejecución distribuida sobre YARN. El servicio spark-live procesa continuamente los eventos de Kafka en VM1.",
      html: `${explain("Aplicaciones Spark y Structured Streaming, con al menos una aplicación ejecutada sobre YARN.", "El identificador de la aplicación SparkPi, el estado final SUCCEEDED y el estado del servicio continuo.")}
        ${code("ejecución y estado de SparkPi en Milton", `${bootDir}
registro=$(mktemp /tmp/defensa-sparkpi-XXXXXX)
bash scripts/yarn.sh 2>&1 | tee "$registro"
app=$(grep -oE 'application_[0-9]+_[0-9]+' "$registro" | tail -n 1)
cd vm1
sudo docker compose exec -T rm yarn application -status "$app"`)}
        ${callout("Qué hace SparkPi", "Genera puntos aleatorios en seis particiones, estima π y delega la asignación del ejecutor a YARN. La salida muestra <code>Pi is roughly</code> y el ResourceManager registra <code>Final-State : SUCCEEDED</code>.")}
        ${code("estado de Spark Structured Streaming", `${vm1Dir}\nsudo docker compose ps spark-live\nsudo docker compose logs --since 10m spark-live`)}
        <p>El servicio continuo consulta Kafka cada 10 segundos y retoma los offsets desde su punto de control. El aviso <code>LOTE_VIVO</code> resume los eventos procesados al cerrar el microlote.</p>
        ${checkbar([["ENT-05","Spark y Structured Streaming mostrados"]])}`,
    },
    {
      id: "lakehouse", nav: "Bronze, Silver y Gold", title: "Transformación y trazabilidad de datos", lead: "Cada capa conserva información distinta sobre el mismo conjunto de eventos.",
      html: `${explain("Evidencias de Bronze, Silver y Gold, cinco conjuntos Gold y tablas Parquet e Iceberg.", "Datos originales, validación y agregados. Los conteos permiten comprobar que un lote válido llega a las tres capas.")}
        <div class="section-block">${grid(["Capa","Ubicación y tratamiento"], [
          ["Bronze","<code>bronze/eventos/</code> conserva el histórico y <code>bronze/vivo/</code> almacena los microlotes nuevos. <code>bronze/catalogos/</code> contiene el CSV de activos y el JSON de severidades."],
          ["Silver","<code>silver_eventos</code> valida campos y fechas, integra los catálogos y deduplica por UUID con MERGE. Iceberg registra los datos Parquet con compresión Snappy."],
          ["Gold","<code>actividad_host</code>, <code>alertas_tipo</code>, <code>fallos_usuario</code>, <code>origenes_bloqueados</code> y <code>resumen_minuto</code>."],
        ])}</div>
        ${code("catálogo y formato vistos desde Trino", `${vm1Dir}
sudo docker compose exec -T trino1 trino --execute 'SHOW TABLES FROM iceberg.seguridad'
sudo docker compose exec -T trino1 trino --execute 'SHOW CREATE TABLE iceberg.seguridad.silver_eventos'`)}
        ${code("comparación de Silver y Gold en SQL Lab", totalSql)}
        ${details("Captura opcional de los conteos en VM1", `<p>El registro compara offsets Kafka, líneas Bronze, totales de Trino y respuestas de Superset. El comando toma la configuración privada del entorno de ejecución.</p>${code("captura en una ruta nueva bajo evidencias", `${bootDir}
set -a
. vm1/.env
set +a
.venv/bin/python apps/evidencia_flujo.py "evidencias/defensa-$(date -u +%Y%m%dT%H%M%SZ).json"`)}`)}
        ${checkbar([["ENT-06","Evidencias Medallion"],["ENT-07","Parquet e Iceberg"]])}`,
    },
    {
      id: "sql", nav: "Diez consultas SQL", title: "Consultas analíticas en Trino", lead: "Trino ejecuta las consultas analíticas sobre el catálogo Iceberg. El repositorio contiene el archivo SQL y los resultados de la prueba.",
      html: `${explain("Diez consultas documentadas con JOIN, CTE, agregaciones, subconsultas, ventanas y análisis temporal.", "El propósito de cada consulta y una ejecución que devuelve filas. Q10 comprueba que dos agregados cuentan el mismo universo.")}
        <div class="link-list">${url(`${local}/sqllab/`, "SQL Lab", "button button-primary")}${file("sql/consultas.sql", "Archivo de consultas SQL")}</div>
        <ol class="step-list">
          <li>Abrir SQL Lab en Superset y seleccionar la base <strong>Trino Seguridad</strong> y el esquema <code>seguridad</code>.</li>
          <li>Copiar una consulta en el editor, pulsar <strong>Run</strong> y revisar las filas resultantes.</li>
        </ol>
        ${code("ejecutar las diez consultas desde Milton", `${vm1Dir}
sudo docker compose exec -T trino1 trino --catalog iceberg --schema seguridad \\
  --file /dev/stdin < ../sql/consultas.sql`)}
        <div class="stack section-block">${sqlBlocks}
        ${details("Las diez consultas en un bloque", code("las diez consultas del repositorio", pipeline))}</div>
        ${checkbar([["ENT-08","Consultas SQL mostradas"]])}`,
    },
    {
      id: "superset", nav: "Cuatro tableros", title: "Tableros de Superset", lead: "Superset visualiza las tablas Gold que consulta mediante Trino.",
      html: `${explain("Cuatro tableros funcionales con su propósito y datos de origen.", "Cada tablero presenta un gráfico y la descripción de su tabla de origen. Actividad por activo permite observar la incorporación de un lote nuevo.")}
        <div class="section-block">${grid(["Tablero","Tabla Gold","Qué revela"], [
          [dashboard(0), "<code>actividad_host</code>", "Compara el total de eventos por activo."],
          [dashboard(1), "<code>resumen_minuto</code>", "Muestra el volumen por minuto en el tiempo de evento."],
          [dashboard(2), "<code>fallos_usuario</code>", "Ordena los usuarios sintéticos por fallos de autenticación."],
          [dashboard(3), "<code>origenes_bloqueados</code>", "Identifica las IP sintéticas con más bloqueos."],
        ])}</div>
        <figure><img src="tablero-actualizado.png" alt="Tablero Actividad por activo con cinco barras y aviso de renovación automática cada treinta segundos."><figcaption>Captura del ensayo del 3 de diciembre. El aviso inferior confirma el temporizador de Superset. ${file("evidencias/tiempo-real-2026-12-03/navegador.json", "Registro del navegador")}.</figcaption></figure>
        ${checkbar([["ENT-09","Cuatro tableros mostrados"]])}`,
    },
    {
      id: "directo", nav: "Prueba sin recargar", title: "El lote llega al tablero abierto", lead: "El productor publica 30 eventos de prueba. Spark los procesa automáticamente y el navegador recibe los datos del gráfico en su siguiente consulta.",
      html: `${explain("Demostración funcional del recorrido de Kafka hasta Superset.", "Una consulta automática antes de publicar, el microlote de Spark y la siguiente consulta automática que refleja el incremento.")}
        <div class="link-list">${dashboard(0, "button button-primary")}${file("docs/FLUJO-TIEMPO-REAL.md", "Evidencia de la prueba registrada")}</div>
        <div class="section-block stack">
          ${panel("1. Medición inicial en el tablero", `<ol class="step-list"><li>Mantener visible el tablero <strong>Actividad por activo</strong>. Abrir <strong>F12 → Red / Network → Fetch/XHR</strong> y filtrar por <code>chart/data</code>.</li><li>Esperar una consulta automática. Localizar <code>result[0].data</code> en <strong>Respuesta / Response</strong>, registrar el total de los cinco hosts y contrastarlo con Trino.</li></ol>${code("total inicial o final en Trino", `${vm1Dir}\nsudo docker compose exec -T trino1 trino --execute \\\n  'SELECT sum(total) AS eventos FROM iceberg.seguridad.actividad_host'`)}`)}
          ${panel("2. Seguimiento de Spark y publicación de 30 eventos", `<p>Abrir los registros de Spark en una sesión SSH de Milton. Ejecutar el productor en una segunda sesión para observar la confirmación de Kafka.</p>${code("terminal de registros", `${vm1Dir}\nsudo docker compose logs -f --since 2m spark-live`)}${code("terminal del productor", `${bootDir}\n.venv/bin/python apps/productor_seguridad.py \\\n  --servidores 10.100.0.1:29092 --topic seguridad.eventos --cantidad 30`)}<p>El productor confirma los 30 eventos. El registro <code>LOTE_VIVO</code> reporta su procesamiento. Ctrl+C en la terminal de registros termina solamente la vista de logs.</p>`)}
          ${panel("3. Comparación con la siguiente respuesta de Superset", `<p>Mantener abierto el tablero, sin recarga manual, hasta la siguiente consulta automática <code>chart/data</code>. Comparar los valores de los cinco hosts tras el microlote. Si la prueba registra un solo lote, el total aumenta en 30. Ejecutar de nuevo la consulta de Trino para contrastar el total.</p>`)}
        </div>
        ${callout("Resultado registrado", "El registro muestra un aumento de 100.060 a 100.090 eventos. El navegador refleja el cambio unos 26 segundos después de la confirmación de Kafka. La demora depende de la carga y del temporizador del tablero.")}
        ${checkbar([["ENT-13","Demostración realizada"]])}`,
    },
    {
      id: "entrega", nav: "Evidencias y cierre", title: "Evidencias y cierre de la defensa", lead: "La entrega conserva la configuración, las mediciones y las pruebas de reproducción.",
      html: `${explain("Informe de pruebas, manual de despliegue, repositorio organizado y defensa técnica.", "Los registros de SparkPi, las capturas antes y después, y el código de los tres nodos en GitHub.")}
        <div class="section-block">${grid(["Documento o evidencia","Qué contiene"], [
          [file("PRUEBAS.md", "Informe de pruebas"), "Resultados de HDFS, YARN y Kafka, conteos, consultas, tableros, rendimiento y recursos."],
          [guide(), "Despliegue por VM, comandos, resultados esperados y prueba en vivo."],
          [url(repo, "Repositorio GitHub"), "Código, Compose, configuraciones, consultas, manual y evidencias."],
          [file("evidencias/vivo-2026-12-03/sparkpi.txt", "Registro de SparkPi"), "Ejecución finalizada en YARN con SUCCEEDED."],
          [file("docs/FLUJO-TIEMPO-REAL.md", "Prueba del flujo continuo"), "Reconciliación de Kafka a Superset, tiempos y reinicio con el mismo punto de control."],
          [file("evidencias/tiempo-real-2026-12-03/tablero-actualizado.png", "Captura de Superset"), "Tablero abierto con aviso de renovación automática."],
        ])}</div>
        ${code("recursos y contenedores en una VM", `${vm1Dir}\ndf -h /\nfree -m\nsudo docker stats --no-stream $(sudo docker compose ps -q)`)}
        <p class="subtle">En los trabajadores se usa la carpeta <code>vm2</code> o <code>vm3</code>. Los archivos <code>evidencias/recursos-vmN.txt</code> guardan las observaciones de la prueba anterior.</p>
        ${callout("Cierre oral", "El proyecto usa datos sintéticos para comprobar una infraestructura real. Kafka recibe los eventos, Spark actualiza Iceberg y Superset vuelve a consultar Trino automáticamente.")}
        ${checkbar([["ENT-10","Informe de pruebas"],["ENT-11","Manual"],["ENT-12","Repositorio"]])}`,
    },
  ];
})();
