#!/usr/bin/env python3
"""Offline tests for the dual-ID7/ID8 RHMI generator."""
import importlib.util
import json
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('mgu_build', os.path.join(HERE, 'build.py'))
build = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = build
spec.loader.exec_module(build)


class DualHmiBuildTest(unittest.TestCase):
    def setUp(self):
        self.app = {
            'id': 'test_app',
            'title': 'Test',
            'screens': [
                {'name': 'VIEW', 'kind': 'canvas', 'buttons': [['PLAY', 'Play']]},
                {'name': 'MENU', 'kind': 'menu', 'settings': True,
                 'items': [['button', 'OPEN', 'Open'], ['twocol', 'STATUS', 'Status']]},
            ],
            'settings': [
                {'key': 'enabled', 'label': 'Enabled', 'type': 'bool', 'default': False},
                {'key': 'quality', 'label': 'Quality', 'type': 'choice', 'default': 'auto',
                 'options': [['auto', 'Auto'], ['high', 'High']]},
            ],
        }

    def test_id8_uses_supported_widgets_and_stable_ids(self):
        xml7, _, _, ids7 = build.build_ui(self.app)
        xml8, ui8, _, ids8 = build.build_ui(self.app, hmi='ID8')

        self.assertEqual(ids7, ids8)
        self.assertIn('widget="LT_State_Laptimer"', xml7)
        self.assertIn('widget="LT_State_Wide_List"', xml8)
        self.assertNotIn('type="dropDownMenu"', xml8)
        self.assertNotIn('property id="9"', xml8)
        self.assertIn(build.HMI8_MARK, [c['name'] for state in ui8['containers'].values()
                                       for c in state['components'].values()])
        components = [c for state in ui8['containers'].values() for c in state['components'].values()]
        quality = next(c for c in components if c['name'] == 'SET_QUALITY')
        self.assertIn('PrimaryText', quality['rows'][0])
        self.assertIn('FrequencyText', quality['rows'][0])
        self.assertTrue(quality['rows'][0]['FrequencyVisible']['value'])

    def test_id7_layout_remains_id7_only(self):
        xml, ui, _, _ = build.build_ui(self.app)
        names = [c['name'] for state in ui['containers'].values() for c in state['components'].values()]

        self.assertIn('type="dropDownMenu"', xml)
        self.assertIn('property id="9"', xml)
        self.assertNotIn(build.HMI8_MARK, names)
        quality = next(c for state in ui['containers'].values() for c in state['components'].values()
                       if c['name'] == 'SET_QUALITY')
        self.assertEqual(quality['type'], 'dropDownMenu')

    def test_sdk_dependency_is_declared_for_post_release_reconstruction(self):
        with tempfile.TemporaryDirectory() as sdk:
            with open(os.path.join(sdk, 'package.json'), 'w', encoding='utf-8') as package:
                json.dump({'name': 'oap-sdk', 'version': '50.23.1'}, package)

            self.assertEqual(build.sdk_dependency(sdk), {'oap-sdk': '50.23.1'})

    def test_sdk_dependency_rejects_invalid_metadata(self):
        with tempfile.TemporaryDirectory() as sdk:
            with open(os.path.join(sdk, 'package.json'), 'w', encoding='utf-8') as package:
                json.dump({'name': 'not-the-sdk', 'version': '50.23.1'}, package)

            with self.assertRaisesRegex(ValueError, 'must name oap-sdk'):
                build.sdk_dependency(sdk)

    def test_manifest_includes_id8_sdk_interfaces(self):
        proxies = build.manifest_for(self.app)['proxies']

        for interface in (
            'de.bmw.infotainment.hmi.entrypoint2.EntryPoint2',
            'de.bmw.infotainment.hmi.entrypoint2.EntryPointManager2',
            'de.bmw.infotainment.hmi.remote2.RemoteHmi2',
            'de.bmw.infotainment.hmi.remote2.RemoteHmiApplication2',
            'de.bmw.infotainment.hmi.resourcemanagement2.ResourceManager2',
            'de.bmw.infotainment.hmi.resourcemanagement2.ResourceBundle2',
            'de.bmw.infotainment.hmi.resourcemanagement2.StringBundle2',
            'de.bmw.infotainment.hmi.usecasemanagement.UseCaseContext',
            'de.bmw.infotainment.telematic.oap.PrivateEntryPoint2',
        ):
            self.assertIn(interface, proxies)


if __name__ == '__main__':
    unittest.main()
