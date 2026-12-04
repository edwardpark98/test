package expo.modules.textrecognizer

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Reads the text in a photo with Google ML Kit's on-device model; the photo is never uploaded.
class TextRecognizerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TextRecognizer")

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject("ERR_CONTEXT", "The app isn't ready yet.", null)
        return@AsyncFunction
      }
      val image = try {
        InputImage.fromFilePath(context, Uri.parse(uri))
      } catch (e: Exception) {
        promise.reject("ERR_IMAGE", "Couldn't read the photo.", e)
        return@AsyncFunction
      }
      val height = image.height.coerceAtLeast(1).toDouble()
      val width = image.width.coerceAtLeast(1).toDouble()

      TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        .process(image)
        .addOnSuccessListener { result ->
          val lines = result.textBlocks.flatMap { it.lines }.map { line ->
            val box = line.boundingBox
            mapOf(
              "text" to line.text,
              "confidence" to 1.0,
              "height" to ((box?.height() ?: 0) / height),
              "top" to ((box?.top ?: 0) / height),
              "left" to ((box?.left ?: 0) / width)
            )
          }
          promise.resolve(lines)
        }
        .addOnFailureListener { e ->
          promise.reject("ERR_RECOGNIZE", e.message ?: "Couldn't read the text.", e)
        }
    }
  }
}
