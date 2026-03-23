"""XML parsing and validation service for BTCPP v4 format."""
from lxml import etree
from pathlib import Path


def parse_bt_xml(xml_str: str) -> dict:
    """Parse BTCPP v4 XML and return structured tree data."""
    root = etree.fromstring(xml_str.encode('utf-8'))

    bt_format = root.get('BTCPP_format', '4')
    trees = {}

    for bt_elem in root.findall('BehaviorTree'):
        tree_id = bt_elem.get('ID', 'unnamed')
        nodes = []
        _parse_node(bt_elem[0] if len(bt_elem) > 0 else None, nodes, None)
        trees[tree_id] = {
            'id': tree_id,
            'nodes': nodes,
        }

    # Parse TreeNodesModel if present
    models = {}
    model_elem = root.find('TreeNodesModel')
    if model_elem is not None:
        for child in model_elem:
            tag = child.tag
            node_id = child.get('ID', tag)
            ports = []
            for port_elem in child:
                port_tag = port_elem.tag
                direction = 'inout'
                if 'input' in port_tag:
                    direction = 'input'
                elif 'output' in port_tag:
                    direction = 'output'
                ports.append({
                    'name': port_elem.get('name', ''),
                    'direction': direction,
                    'type': port_elem.get('type', ''),
                    'default': port_elem.get('default', ''),
                    'description': port_elem.text or '',
                })
            models[node_id] = {
                'category': _infer_category(tag),
                'ports': ports,
            }

    includes = []
    for inc in root.findall('include'):
        includes.append(inc.get('path', ''))

    return {
        'format': bt_format,
        'trees': trees,
        'models': models,
        'includes': includes,
        'mainTreeId': root.get('main_tree_to_execute'),
    }


def _parse_node(elem, nodes: list, parent_uid: str | None, uid_counter: list | None = None):
    """Recursively parse XML element into node data."""
    if elem is None:
        return

    if uid_counter is None:
        uid_counter = [0]

    uid = str(uid_counter[0])
    uid_counter[0] += 1

    tag = elem.tag
    node_id = elem.get('ID', tag)

    # Determine category from tag or well-known names
    category = _infer_category(tag)

    # Extract ports (all attributes except ID, name)
    ports = []
    skip_attrs = {'ID', 'name'}
    for attr_name, attr_value in elem.attrib.items():
        if attr_name not in skip_attrs:
            ports.append({'name': attr_name, 'value': attr_value})

    children_uids = []
    for child_elem in elem:
        child_uid = str(uid_counter[0])
        children_uids.append(child_uid)
        _parse_node(child_elem, nodes, uid, uid_counter)

    nodes.append({
        'uid': uid,
        'registrationName': node_id,
        'instanceName': elem.get('name', ''),
        'category': category,
        'ports': ports,
        'children': children_uids,
        'parentUid': parent_uid,
    })


CONTROL_NODES = {
    'Sequence', 'ReactiveSequence', 'SequenceWithMemory',
    'Selector', 'Fallback', 'ReactiveFallback', 'FallbackWithMemory',
    'Parallel', 'ParallelAll',
    'IfThenElse', 'WhileDoElse',
    'Switch2', 'Switch3', 'Switch4', 'Switch5', 'Switch6',
}

DECORATOR_NODES = {
    'Inverter', 'ForceSuccess', 'ForceFailure',
    'Repeat', 'RetryUntilSuccessful',
    'KeepRunningUntilFailure', 'RunOnce',
    'Delay', 'Timeout',
    'Decorator',
}


def _infer_category(tag: str) -> str:
    if tag in CONTROL_NODES or tag == 'Control':
        return 'Control'
    if tag in DECORATOR_NODES:
        return 'Decorator'
    if tag == 'Condition' or tag == 'ScriptCondition':
        return 'Condition'
    if tag == 'SubTree' or tag == 'SubTreePlus':
        return 'SubTree'
    if tag == 'Action':
        return 'Action'
    # Default: if it has children, likely Control; otherwise Action
    return 'Action'


def validate_bt_xml(xml_str: str) -> list[str]:
    """Validate BTCPP v4 XML and return list of error messages."""
    errors = []
    try:
        root = etree.fromstring(xml_str.encode('utf-8'))
        bt_format = root.get('BTCPP_format')
        if bt_format is None:
            errors.append("Missing BTCPP_format attribute on root element")

        bt_trees = root.findall('BehaviorTree')
        if len(bt_trees) == 0:
            errors.append("No <BehaviorTree> elements found")

        tree_ids = set()
        for bt in bt_trees:
            tid = bt.get('ID')
            if tid is None:
                errors.append("BehaviorTree missing ID attribute")
            elif tid in tree_ids:
                errors.append(f"Duplicate BehaviorTree ID: {tid}")
            else:
                tree_ids.add(tid)

    except etree.XMLSyntaxError as e:
        errors.append(f"XML syntax error: {e}")

    return errors
