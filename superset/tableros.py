"""Crea cuatro tableros con consultas sobre tablas Gold. Se ejecuta en el contexto de Superset."""
import json
from superset.app import create_app
app = create_app()
with app.app_context():
    from superset import db
    from superset.models.core import Database
    from superset.models.dashboard import Dashboard
    from superset.models.slice import Slice
    from superset.connectors.sqla.models import SqlaTable
    area = db.session.query(Database).filter_by(database_name="Trino Seguridad").one_or_none()
    if area is None:
        area = Database(database_name="Trino Seguridad", sqlalchemy_uri="trino://superset@trino1:8080/iceberg/seguridad")
        db.session.add(area)
        db.session.flush()
    planes = [
        ("Actividad por activo","actividad_host","host","total","Compara el volumen de eventos de los activos mediante la tabla Gold de actividad."),
        ("Evolución de eventos por minuto","resumen_minuto","inicio","total","Describe la evolución temporal del volumen a partir de las ventanas de un minuto de Structured Streaming."),
        ("Autenticaciones fallidas","fallos_usuario","usuario","fallos","Identifica los usuarios sintéticos con más fallos de autenticación."),
        ("Bloqueos por origen","origenes_bloqueados","ip_origen","bloqueos","Compara los orígenes sintéticos por cantidad de accesos bloqueados.")
    ]
    for idx,(titulo, tabla, dimension, metrica, texto) in enumerate(planes,1):
        ds = db.session.query(SqlaTable).filter_by(database_id=area.id,schema="seguridad",table_name=tabla).one_or_none()
        if ds is None:
            ds=SqlaTable(database=area,schema="seguridad",table_name=tabla)
            db.session.add(ds); db.session.flush()
        ds.fetch_metadata()
        chart=db.session.query(Slice).filter_by(slice_name=titulo,datasource_id=ds.id).one_or_none()
        if chart is None:
            chart=Slice(slice_name=titulo,datasource_id=ds.id,datasource_type="table",viz_type="table")
            db.session.add(chart)
        metric={"expressionType":"SQL","sqlExpression":"SUM("+metrica+")","label":metrica,"optionName":"metric_"+metrica}
        grafico = "echarts_timeseries_line" if idx == 2 else "echarts_timeseries_bar"
        chart.viz_type = grafico
        params={"viz_type":grafico,"datasource":str(ds.id)+"__table","x_axis":dimension,"groupby":[],"metrics":[metric],"row_limit":20,"show_legend":False,"adhoc_filters":[],"time_range":"No filter"}
        chart.params=json.dumps(params); chart.description=texto
        chart.cache_timeout = -1
        orden = [[dimension,False]] if idx==2 else [[metric,False]]
        if idx == 2:
            params["order_desc"] = True
            chart.params = json.dumps(params)
        chart.query_context=json.dumps({"datasource":{"id":ds.id,"type":"table"},"force":False,"queries":[{"columns":[dimension],"metrics":[metric],"orderby":orden,"row_limit":20,"filters":[],"extras":{}}],"form_data":params,"result_format":"json","result_type":"full"})
        db.session.flush()
        slug="seguridad-"+str(idx)
        board=db.session.query(Dashboard).filter_by(slug=slug).one_or_none()
        if board is None:
            board=Dashboard(dashboard_title=titulo,slug=slug)
            db.session.add(board)
        board.dashboard_title=titulo
        board.published=True; board.slices=[chart]; board.description=texto
        metadata = json.loads(board.json_metadata or "{}")
        metadata.update(refresh_frequency=30, timed_refresh_immune_slices=[])
        board.json_metadata = json.dumps(metadata)
        key="CHART-"+str(chart.id)
        board.position_json=json.dumps({"DASHBOARD_VERSION_KEY":"v2","ROOT_ID":{"id":"ROOT_ID","type":"ROOT","children":["GRID_ID"]},"GRID_ID":{"id":"GRID_ID","type":"GRID","children":["ROW-1"],"parents":["ROOT_ID"]},"ROW-1":{"id":"ROW-1","type":"ROW","children":[key],"parents":["ROOT_ID","GRID_ID"],"meta":{"background":"BACKGROUND_TRANSPARENT"}} ,key:{"id":key,"type":"CHART","children":[],"parents":["ROOT_ID","GRID_ID","ROW-1"],"meta":{"chartId":chart.id,"width":12,"height":50,"sliceName":titulo}}})
        layout=json.loads(board.position_json)
        layout["ROW-0"]={"id":"ROW-0","type":"ROW","children":["MD-1"],"parents":["ROOT_ID","GRID_ID"],"meta":{"background":"BACKGROUND_TRANSPARENT"}}
        layout["MD-1"]={"id":"MD-1","type":"MARKDOWN","children":[],"parents":["ROOT_ID","GRID_ID","ROW-0"],"meta":{"code":texto+" Fuente: iceberg.seguridad."+tabla+".","width":12,"height":12}}
        layout["GRID_ID"]["children"]=["ROW-0","ROW-1"]
        board.position_json=json.dumps(layout)
        db.session.commit()
        print(slug, tabla, texto)
