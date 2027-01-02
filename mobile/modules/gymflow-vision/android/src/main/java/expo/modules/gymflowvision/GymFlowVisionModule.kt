package expo.modules.gymflowvision

import android.net.Uri
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.label.ImageLabeling
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions
import com.google.mlkit.vision.pose.PoseDetection
import com.google.mlkit.vision.pose.defaults.PoseDetectorOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GymFlowVisionModule : Module() {
  private var stepManager: SensorManager? = null
  private var motionManager: SensorManager? = null
  private var motionListener: SensorEventListener? = null
  private fun stopMotion() {
    motionListener?.let { motionManager?.unregisterListener(it) }
    motionManager = null
    motionListener = null
  }

  // Send timestamped magnitudes in small batches, never orientation or location.
  // Use a fresh buffer per subscription so pause/resume cannot replay old samples.
  private fun startMotion(): Boolean {
    stopMotion()
    val manager = manager()
    val sensor = manager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return false
    val listener = object : SensorEventListener {
      val batch = ArrayList<List<Double>>(10)
      override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
      override fun onSensorChanged(event: SensorEvent) {
        val x = event.values[0].toDouble()
        val y = event.values[1].toDouble()
        val z = event.values[2].toDouble()
        val ms = event.timestamp / 1_000_000.0
        batch.add(listOf(ms, kotlin.math.sqrt(x*x + y*y + z*z)))
        if (batch.size >= 10 || ms - batch.first()[0] >= 180.0) {
          sendEvent("motionSamples", mapOf("samples" to batch.toList()))
          batch.clear()
        }
      }
    }
    if (!manager.registerListener(listener, sensor, 20_000)) return false
    motionManager = manager
    motionListener = listener
    return true
  }
  private val stepListener = object : android.hardware.SensorEventListener {
    override fun onAccuracyChanged(sensor: android.hardware.Sensor?, accuracy: Int) = Unit
    override fun onSensorChanged(event: android.hardware.SensorEvent) {
      if (event.sensor.type == Sensor.TYPE_STEP_DETECTOR) {
        if (event.values[0] == 1f) sendEvent("stepReading", mapOf("delta" to 1))
      } else sendEvent("stepReading", mapOf("raw" to event.values[0].toDouble()))
    }
  }
  private fun stopSteps() {
    stepManager?.unregisterListener(stepListener)
    stepManager = null
  }
  private fun manager() = requireNotNull(appContext.reactContext)
    .getSystemService(android.content.Context.SENSOR_SERVICE) as android.hardware.SensorManager

  private val pose by lazy {
    PoseDetection.getClient(PoseDetectorOptions.Builder().setDetectorMode(PoseDetectorOptions.STREAM_MODE).build())
  }
  private val classifier by lazy { ImageLabeling.getClient(ImageLabelerOptions.DEFAULT_OPTIONS) }
  private val names = mapOf(11 to "leftShoulder",12 to "rightShoulder",13 to "leftElbow",14 to "rightElbow",15 to "leftWrist",16 to "rightWrist",23 to "leftHip",24 to "rightHip",25 to "leftKnee",26 to "rightKnee",27 to "leftAnkle",28 to "rightAnkle")
  private fun image(uri:String):InputImage {
    val context = requireNotNull(appContext.reactContext)
    val parsed = Uri.parse(uri)
    require(parsed.scheme == "file")
    val file = java.io.File(requireNotNull(parsed.path)).canonicalFile
    require(file.path.startsWith(context.cacheDir.canonicalPath + java.io.File.separator))
    return InputImage.fromFilePath(context,Uri.fromFile(file))
  }
  override fun definition() = ModuleDefinition {
    Name("GymFlowVision")
    Events("stepReading", "motionSamples")
    Function("startMotion") { startMotion() }
    Function("stopMotion") { stopMotion() }
    Function("hasStepSensor") { manager().getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null || manager().getDefaultSensor(Sensor.TYPE_STEP_DETECTOR) != null }
    Function("startSteps") {
      stopSteps()
      val manager = manager()
      val registered = listOf(Sensor.TYPE_STEP_COUNTER, Sensor.TYPE_STEP_DETECTOR).any { type ->
        val sensor = manager.getDefaultSensor(type)
        sensor != null && manager.registerListener(stepListener, sensor, SensorManager.SENSOR_DELAY_NORMAL)
      }
      if (registered) stepManager = manager
      registered
    }
    Function("stopSteps") { stopSteps() }
    AsyncFunction("exportWorkout") { id:String, name:String, started:Double, ended:Double, duration:Double, pauses:String ->
      require(android.os.Build.VERSION.SDK_INT >= 34) { "Health Connect requires Android 14 or later." }
      HealthExport.workout(requireNotNull(appContext.reactContext),id,name,started.toLong(),ended.toLong(),duration.toLong(),pauses)
    }
    AsyncFunction("syncWidget") { json:String -> WorkoutWidget.sync(requireNotNull(appContext.reactContext),json) }
    AsyncFunction("labels") { uri:String ->
      Tasks.await(classifier.process(image(uri))).map { mapOf("name" to it.text, "confidence" to it.confidence) }
    }
    AsyncFunction("pose") { uri:String ->
      val frame = image(uri)
      val rotated = frame.rotationDegrees == 90 || frame.rotationDegrees == 270
      val width = if (rotated) frame.height else frame.width
      val height = if (rotated) frame.width else frame.height
      Tasks.await(pose.process(frame)).allPoseLandmarks.mapNotNull { p ->
        names[p.landmarkType]?.let { name -> mapOf("name" to name,"x" to p.position.x / width, "y" to p.position.y / height,"confidence" to p.inFrameLikelihood) }
      }
    }
    OnDestroy { stopSteps(); stopMotion(); pose.close(); classifier.close() }
  }
}

