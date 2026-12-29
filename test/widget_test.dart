import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:huzur/main.dart';

void main() {
  test('HuzurApp can be instantiated as const widget', () {
    const app = HuzurApp();
    expect(app, isA<StatelessWidget>());
  });

  test('MainScreen can be instantiated as const widget', () {
    const screen = MainScreen();
    expect(screen, isA<StatefulWidget>());
  });
}
