"""Verificación de consultas y tableros. Los resultados públicos excluyen secretos."""
import json
from pathlib import Path
import requests
import trino

root = Path(__file__).resolve().parents[1]
salida = root / "evidencias"
salida.mkdir(exist_ok=True)
conn = trino.dbapi.connect(host="10.100.0.1", port=18080, user="revision", catalog="iceberg", schema="seguridad")
cursor = conn.cursor()
consultas = [s.strip() for s in (root / "sql/consultas.sql").read_text().split(";") if s.strip()]
pruebas = []
for numero, sql in enumerate(consultas, 1):
    cursor.execute(sql)
    filas = cursor.fetchall()
    assert filas, f"Consulta {numero} vacía"
    pruebas.append({"consulta":numero, "filas":len(filas), "muestra":filas[:3]})
assert len(pruebas)==10 and pruebas[-1]["muestra"][0][2]==0
(salida / "consultas.json").write_text(json.dumps(pruebas, default=str, indent=2))
print("Consultas verificadas:", len(pruebas))

url = "http://10.100.0.1:18088"
s = requests.Session()
auth = s.post(url+"/api/v1/security/login", json={"username":"docente","password":(root/"vm1/.docente").read_text().strip(),"provider":"db","refresh":True},timeout=30)
auth.raise_for_status()
s.headers["Authorization"]="Bearer "+auth.json()["access_token"]
csrf=s.get(url+"/api/v1/security/csrf_token/", timeout=30)
csrf.raise_for_status()
s.headers["X-CSRFToken"]=csrf.json()["result"]
s.headers["Referer"]=url+"/"
boards=[]
titulos = ["Actividad por activo", "Evolución de eventos por minuto",
           "Autenticaciones fallidas", "Bloqueos por origen"]
for idx, titulo in enumerate(titulos, 1):
    slug="seguridad-"+str(idx)
    r=s.get(url+"/api/v1/dashboard/"+slug, timeout=30)
    r.raise_for_status()
    board=r.json()["result"]
    assert board["dashboard_title"] == titulo, slug
    charts=s.get(url+"/api/v1/dashboard/"+str(board["id"])+"/charts",timeout=30)
    charts.raise_for_status()
    chart=charts.json()["result"][0]
    detail=s.get(url+"/api/v1/chart/"+str(chart["id"]),timeout=30)
    detail.raise_for_status()
    query=detail.json()["result"]["query_context"]
    result=s.post(url+"/api/v1/chart/data",json=json.loads(query) if isinstance(query,str) else query,timeout=90)
    result.raise_for_status()
    datos=result.json()["result"][0]
    assert datos.get("status")=="success" and datos["data"], slug
    boards.append({"titulo":board["dashboard_title"],"slug":slug,"grafico":chart["id"],"filas":len(datos["data"])})
(salida/"tableros.json").write_text(json.dumps(boards,indent=2,ensure_ascii=False))
print("Tableros con resultados:",len(boards))
