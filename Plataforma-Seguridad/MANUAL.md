# Instalación, despliegue y revisión del laboratorio

## 1. Infraestructura y red

Cada instancia conserva su dirección en WireGuard. El directorio de trabajo es `/opt/lake-seguridad`. La distribución del repositorio mantiene la estructura de subcarpetas; el nodo principal contiene `vm1`, y los trabajadores utilizan `vm2` y `vm3`. La instalación presupone Docker Engine, Compose v2, WireGuard activo y permisos administrativos. El material de SSH se conserva en la documentación de infraestructura del proyecto.

El script `scripts/red.sh` recibe el número del nodo. La ejecución comienza en VM1 y continúa en VM2 y VM3. El gestor crea una red overlay adjuntable con MTU 1320. Los trabajadores se unen mediante el token de trabajador que administra Docker. El servicio de filtrado reserva los puertos de coordinación y VXLAN para la red privada. El token se suministra por sesión administrativa.

## 2. Configuración por nodo

`scripts/entorno-vm1.sh` genera el identificador del clúster Kafka, los secretos del catálogo y del almacenamiento, y la credencial técnica que usan las comprobaciones de Superset. El archivo `vm1/.env` y las credenciales `vm1/.docente` y `vm1/.admin` tienen acceso local restringido. Los archivos `vm2/.env` y `vm3/.env` reciben únicamente `KRAFT_ID` y `S3_SECRET` del gestor por SSH. La identidad KRaft se conserva entre reinicios.

`scripts/preparar-nodo.sh 1`, `scripts/preparar-nodo.sh 2` y `scripts/preparar-nodo.sh 3` describen la preparación de cada VM. La sesión Bash recupera las configuraciones de referencia desde la imagen Hadoop, prepara la propiedad de los volúmenes y valida el modelo Compose. En Milton también incorpora el controlador JDBC de PostgreSQL, el entorno Python y las dependencias del laboratorio. El script genera un archivo privado para la conexión JDBC de Hive Metastore y lo monta como configuración de solo lectura. La base `metastore_lab` se inicializa al crear el volumen PostgreSQL. En la actualización del primer ensayo se crea en el volumen existente y conserva la base anterior. Los comandos de administración se ejecutan desde el directorio de la VM correspondiente.

## 3. Aplicación de prueba en HDFS y YARN

La sesión de VM1 crea los directorios empleados por Spark y Hive. El sistema permite escritura compartida en el directorio temporal de HDFS. SparkPi utiliza el modo cliente de Spark sobre YARN con un ejecutor y seis particiones de cálculo.

```bash
cd /opt/lake-seguridad/vm1
sudo docker compose exec -T nn hdfs dfs -mkdir -p /user/hadoop /tmp /user/hive/warehouse
sudo docker compose exec -T nn hdfs dfs -chmod 1777 /tmp
sudo docker compose exec -T nn hdfs dfs -chmod 777 /user/hive/warehouse
cd ..
bash scripts/yarn.sh
```

## 4. Datos y transformación

`bash scripts/eventos.sh` crea el tópico con tres particiones y tres réplicas, carga los catálogos y publica 100.000 eventos en el tópico vacío. El productor usa el host como clave de partición y cuenta confirmaciones del broker. El consumidor Python de revisión usa un grupo independiente de Spark y registra los mensajes válidos y los descartes. El servicio `spark-live` de VM1 consume los eventos automáticamente, materializa Bronze y Silver y publica las tablas Gold. Las dependencias de Maven quedan en la caché local de Ivy y el servicio reutiliza su punto de control al reiniciar.

```bash
cd /opt/lake-seguridad/vm1
sudo docker compose ps spark-live
sudo docker compose logs --since 10m spark-live
```

## 5. Consultas, visualización y revisión

Las diez consultas documentadas se encuentran en `sql/consultas.sql`. Los tableros se registran con `superset/tableros.py` una vez que existen las tablas Gold. La inicialización de Superset incluye la migración de metadatos, la preparación de las cuentas y el registro de permisos. Para la defensa, el equipo utiliza `admin`. La ficha privada de la presentación contiene su contraseña, que también se conserva en `vm1/.admin`. La cuenta técnica `docente` se usa en los scripts de verificación. La aplicación se encuentra en `http://10.100.0.1:18088` dentro de la malla. Una sesión SSH con reenvío local permite abrir `http://127.0.0.1:18088` desde el equipo de la defensa.

```bash
ssh -N -L 127.0.0.1:18088:10.100.0.1:18088 USUARIO_SSH@IP_PUBLICA_MILTON
```

```bash
cd /opt/lake-seguridad/vm1
sudo docker compose exec -T superset superset db upgrade
sudo docker compose exec -T superset superset fab create-admin --username docente --firstname Docente --lastname Laboratorio --email docente@example.invalid --password "$(cat .docente)"
sudo docker compose exec -T superset superset init
sudo docker compose exec -T superset python - < ../superset/tableros.py
cd ..
python3 apps/cuenta_superset.py
.venv/bin/python apps/validar.py
```

El script `apps/cuenta_superset.py` solicita la contraseña de `admin` en privado y verifica el acceso. Docker Compose conserva la configuración del servicio y su volumen de metadatos. La contraseña de inicio de sesión se gestiona en Superset.

El script `scripts/verificar-nodo.sh` reúne el estado de los contenedores y los recursos de cada máquina. En VM1 también consulta HDFS, YARN, Kafka y Trino. Las URL internas utilizan la red privada del laboratorio. El informe de pruebas identifica el estado observado y el alcance de la demostración técnica.

## 6. Verificación de un lote nuevo

La prueba en vivo toma una fotografía antes de la publicación y otra después de materializar el flujo. El script `apps/evidencia_flujo.py` consulta directamente los offsets de Kafka, los objetos de Bronze, las tablas de Trino y la API de Superset. El tablero que permanece abierto renueva sus consultas cada 30 segundos. La segunda fotografía se toma cuando el tablero refleja el lote nuevo.

```bash
cd /opt/lake-seguridad
mkdir -p evidencias/ensayo-nuevo
set -a
. vm1/.env
set +a
.venv/bin/python apps/evidencia_flujo.py evidencias/ensayo-nuevo/antes.json
.venv/bin/python apps/productor_seguridad.py --servidores 10.100.0.1:29092 --cantidad 30
.venv/bin/python apps/evidencia_flujo.py evidencias/ensayo-nuevo/despues.json
```

Cada captura utiliza un nombre nuevo y conserva las evidencias previas. El [informe del flujo continuo](docs/FLUJO-TIEMPO-REAL.md) presenta su verificación y enlaza el registro del ensayo anterior para comparación.
