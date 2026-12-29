import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: Color(0xFF060913),
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const HuzurApp());
}

class HuzurApp extends StatelessWidget {
  const HuzurApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Huzur - Bütünsel Meditasyon & Farkındalık',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF060913),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF38BDF8),
          brightness: Brightness.dark,
        ),
      ),
      home: const MainScreen(),
    );
  }
}

class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  static const MethodChannel _nativeChannel = MethodChannel('com.mraery.huzur/native');

  late final WebViewController _controller;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFF060913))
      ..addJavaScriptChannel(
        'HuzurNative',
        onMessageReceived: _handleJsMessage,
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (String url) {
            if (mounted) setState(() => _isLoading = true);
          },
          onPageFinished: (String url) {
            if (mounted) setState(() => _isLoading = false);
          },
          onWebResourceError: (WebResourceError error) {
            debugPrint('WebView error: ${error.description}');
          },
        ),
      )
      ..loadFlutterAsset('assets/web/index.html');

    final platform = _controller.platform;
    if (platform is AndroidWebViewController) {
      platform.setMediaPlaybackRequiresUserGesture(false);
    }
  }

  @override
  void dispose() {
    _setWakelock(false);
    super.dispose();
  }

  Future<void> _setWakelock(bool enabled) async {
    try {
      await _nativeChannel.invokeMethod('setWakelock', {'enabled': enabled});
    } catch (e) {
      debugPrint('Wakelock call error: $e');
    }
  }

  Future<void> _notifyJs(String action, bool success, String message) async {
    final jsAction = jsonEncode(action);
    final jsMsg = jsonEncode(message);
    try {
      await _controller.runJavaScript(
        'if (window.onNativeResult) window.onNativeResult($jsAction, ${success ? 'true' : 'false'}, $jsMsg);',
      );
    } catch (e) {
      debugPrint('Notify JS error: $e');
    }
  }

  String _extractBase64(String dataUrl) {
    final commaIdx = dataUrl.indexOf(',');
    if (commaIdx >= 0 && commaIdx + 1 < dataUrl.length) {
      return dataUrl.substring(commaIdx + 1);
    }
    return dataUrl;
  }

  Future<void> _handleJsMessage(JavaScriptMessage message) async {
    try {
      final dynamic decoded = jsonDecode(message.message);
      if (decoded is! Map<String, dynamic>) return;
      final action = decoded['action'] as String?;

      switch (action) {
        case 'haptic':
          final type = decoded['type'] as String? ?? 'light';
          if (type == 'medium') {
            await HapticFeedback.mediumImpact();
          } else if (type == 'selection') {
            await HapticFeedback.selectionClick();
          } else {
            await HapticFeedback.lightImpact();
          }
          break;

        case 'wakelock':
          final enabled = decoded['enabled'] == true;
          await _setWakelock(enabled);
          break;

        case 'copyText':
          final text = decoded['text'] as String? ?? '';
          if (text.isNotEmpty) {
            await Clipboard.setData(ClipboardData(text: text));
          }
          break;

        case 'saveImage':
          final filename = decoded['filename'] as String? ?? 'huzur_kart.png';
          final dataUrl = decoded['dataUrl'] as String? ?? '';
          final base64Str = _extractBase64(dataUrl);
          try {
            final saved = await _nativeChannel.invokeMethod<bool>('saveImage', {
              'filename': filename,
              'base64': base64Str,
            });
            await _notifyJs(
              'saveImage',
              saved == true,
              saved == true ? 'Görsel galeriye kaydedildi ✨' : 'Görsel kaydedilemedi',
            );
          } catch (e) {
            await _notifyJs('saveImage', false, 'Görsel kaydedilemedi');
          }
          break;

        case 'shareImage':
          final filename = decoded['filename'] as String? ?? 'huzur_kart.png';
          final text = decoded['text'] as String? ?? 'Huzur - Günlük Olumlama';
          final dataUrl = decoded['dataUrl'] as String? ?? '';
          final base64Str = _extractBase64(dataUrl);
          try {
            await _nativeChannel.invokeMethod<bool>('shareImage', {
              'filename': filename,
              'text': text,
              'base64': base64Str,
            });
          } catch (e) {
            await _notifyJs('shareImage', false, 'Paylaşım ekranı açılamadı');
          }
          break;

        case 'exitApp':
          await _setWakelock(false);
          SystemNavigator.pop();
          break;
      }
    } catch (e) {
      debugPrint('JS bridge error: $e');
    }
  }

  Future<void> _handleBackPressed() async {
    try {
      final result = await _controller.runJavaScriptReturningResult(
        'window.handleNativeBack ? window.handleNativeBack() : "exit"',
      );
      final normalized = result.toString().replaceAll('"', '').trim();
      if (normalized == 'exit') {
        await _setWakelock(false);
        SystemNavigator.pop();
      }
    } catch (e) {
      if (await _controller.canGoBack()) {
        await _controller.goBack();
      } else {
        await _setWakelock(false);
        SystemNavigator.pop();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await _handleBackPressed();
      },
      child: Scaffold(
        backgroundColor: const Color(0xFF060913),
        body: SafeArea(
          child: Stack(
            children: [
              WebViewWidget(controller: _controller),
              if (_isLoading)
                Container(
                  color: const Color(0xFF060913),
                  child: const Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('🪷', style: TextStyle(fontSize: 44)),
                        SizedBox(height: 14),
                        Text(
                          'Huzur',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 0.6,
                          ),
                        ),
                        SizedBox(height: 18),
                        SizedBox(
                          width: 26,
                          height: 26,
                          child: CircularProgressIndicator(
                            color: Color(0xFF38BDF8),
                            strokeWidth: 2.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
