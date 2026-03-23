"""Nav2 BT node definitions parser and example tree loader."""
import os
from lxml import etree

NAV2_NODES_XML = "/opt/ros/jazzy/share/nav2_behavior_tree/nav2_tree_nodes.xml"
NAV2_EXAMPLES_DIR = "/opt/ros/jazzy/share/nav2_bt_navigator/behavior_trees/"


def is_nav2_available() -> bool:
    return os.path.exists(NAV2_NODES_XML)


def parse_nav2_node_definitions(xml_path: str = NAV2_NODES_XML) -> list[dict]:
    if not os.path.exists(xml_path):
        return []

    tree = etree.parse(xml_path)
    root = tree.getroot()
    nodes = []

    for tag in ("Action", "Condition", "Control", "Decorator", "SubTree"):
        for elem in root.iter(tag):
            node_id = elem.get("ID")
            if not node_id:
                continue
            ports = []
            for port_elem in elem:
                port_tag = port_elem.tag
                direction = "inout"
                if "input" in port_tag:
                    direction = "input"
                elif "output" in port_tag:
                    direction = "output"
                ports.append({
                    "name": port_elem.get("name", ""),
                    "direction": direction,
                    "type": port_elem.get("type", ""),
                    "defaultValue": port_elem.get("default", ""),
                    "description": (port_elem.text or "").strip(),
                })
            nodes.append({
                "id": node_id,
                "category": tag,
                "ports": ports,
            })

    return nodes


def list_nav2_examples() -> list[dict]:
    if not os.path.exists(NAV2_EXAMPLES_DIR):
        return []
    files = []
    for f in sorted(os.listdir(NAV2_EXAMPLES_DIR)):
        if f.endswith(".xml"):
            name = f.replace(".xml", "").replace("_", " ").title()
            files.append({"name": name, "filename": f})
    return files


def load_nav2_example(filename: str) -> str:
    path = os.path.join(NAV2_EXAMPLES_DIR, filename)
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Example not found: {filename}")
    # Prevent path traversal
    real = os.path.realpath(path)
    if not real.startswith(os.path.realpath(NAV2_EXAMPLES_DIR)):
        raise ValueError("Invalid filename")
    with open(path) as f:
        return f.read()
