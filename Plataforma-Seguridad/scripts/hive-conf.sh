#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../vm1"
umask 077
python3 - <<'PY'
import os
import pathlib
import xml.etree.ElementTree as xml

values = dict(line.split("=", 1) for line in pathlib.Path(".env").read_text().splitlines() if "=" in line)
conf = xml.Element("configuration")
for key, value in {
    "javax.jdo.option.ConnectionDriverName": "org.postgresql.Driver",
    "javax.jdo.option.ConnectionURL": "jdbc:postgresql://postgres:5432/metastore_lab",
    "javax.jdo.option.ConnectionUserName": "hive",
    "javax.jdo.option.ConnectionPassword": values["PG_SECRET"],
}.items():
    prop = xml.SubElement(conf, "property")
    xml.SubElement(prop, "name").text = key
    xml.SubElement(prop, "value").text = value
tmp = pathlib.Path("hive-site.privado.xml.nuevo")
xml.ElementTree(conf).write(tmp, encoding="utf-8", xml_declaration=True)
tmp.chmod(0o600)
os.replace(tmp, "hive-site.privado.xml")
PY
