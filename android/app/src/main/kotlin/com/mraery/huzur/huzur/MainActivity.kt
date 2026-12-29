package com.mraery.huzur.huzur

import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.WindowManager
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.io.FileOutputStream

class MainActivity : FlutterActivity() {
    companion object {
        private const val CHANNEL = "com.mraery.huzur/native"
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL).setMethodCallHandler { call, result ->
            when (call.method) {
                "setWakelock" -> {
                    val enabled = call.argument<Boolean>("enabled") ?: false
                    runOnUiThread {
                        if (enabled) {
                            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                        } else {
                            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                        }
                    }
                    result.success(true)
                }

                "saveImage" -> {
                    val filename = sanitizeFilename(call.argument<String>("filename") ?: "huzur_kart.png")
                    val base64Data = call.argument<String>("base64") ?: ""
                    try {
                        val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                        val saved = savePngToGallery(filename, bytes)
                        result.success(saved)
                    } catch (e: Exception) {
                        result.error("SAVE_FAILED", e.message, null)
                    }
                }

                "shareImage" -> {
                    val filename = sanitizeFilename(call.argument<String>("filename") ?: "huzur_kart.png")
                    val text = call.argument<String>("text") ?: "Huzur - Günlük Olumlama"
                    val base64Data = call.argument<String>("base64") ?: ""
                    try {
                        val bytes = Base64.decode(base64Data, Base64.DEFAULT)
                        sharePngImage(filename, text, bytes)
                        result.success(true)
                    } catch (e: Exception) {
                        result.error("SHARE_FAILED", e.message, null)
                    }
                }

                else -> result.notImplemented()
            }
        }
    }

    private fun sanitizeFilename(raw: String): String {
        val cleaned = raw.replace(Regex("[^a-zA-Z0-9._-]"), "_")
        return if (cleaned.endsWith(".png", ignoreCase = true)) cleaned else "$cleaned.png"
    }

    private fun savePngToGallery(filename: String, bytes: ByteArray): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = applicationContext.contentResolver
            val contentValues = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, filename)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Huzur")
                put(MediaStore.Images.Media.IS_PENDING, 1)
            }
            val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, contentValues)
                ?: return false
            resolver.openOutputStream(uri)?.use { stream ->
                stream.write(bytes)
                stream.flush()
            } ?: return false
            contentValues.clear()
            contentValues.put(MediaStore.Images.Media.IS_PENDING, 0)
            resolver.update(uri, contentValues, null, null)
            true
        } else {
            val picturesDir = getExternalFilesDir(Environment.DIRECTORY_PICTURES) ?: filesDir
            val huzurDir = File(picturesDir, "Huzur")
            if (!huzurDir.exists()) huzurDir.mkdirs()
            val outFile = File(huzurDir, filename)
            FileOutputStream(outFile).use { stream ->
                stream.write(bytes)
                stream.flush()
            }
            true
        }
    }

    private fun sharePngImage(filename: String, text: String, bytes: ByteArray) {
        val sharedDir = File(cacheDir, "shared_cards")
        if (!sharedDir.exists()) sharedDir.mkdirs()

        // Eski geçici paylaşım dosyalarını temizle
        sharedDir.listFiles()?.forEach { oldFile ->
            if (oldFile.name != filename) oldFile.delete()
        }

        val outFile = File(sharedDir, filename)
        FileOutputStream(outFile).use { stream ->
            stream.write(bytes)
            stream.flush()
        }

        val contentUri = FileProvider.getUriForFile(
            this,
            "${applicationContext.packageName}.fileprovider",
            outFile
        )

        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, contentUri)
            putExtra(Intent.EXTRA_TEXT, text)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        startActivity(Intent.createChooser(shareIntent, "Olumlama Kartını Paylaş"))
    }
}
