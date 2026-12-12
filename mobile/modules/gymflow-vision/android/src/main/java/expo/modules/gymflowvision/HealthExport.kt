package expo.modules.gymflowvision

import android.app.Activity
import android.content.Context
import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.InsertRecordsResponse
import android.health.connect.datatypes.ExerciseSegment
import android.health.connect.datatypes.ExerciseSegmentType
import android.health.connect.datatypes.ExerciseSessionRecord
import android.health.connect.datatypes.ExerciseSessionType
import android.health.connect.datatypes.Metadata
import android.os.Bundle
import android.os.OutcomeReceiver
import android.widget.TextView
import androidx.annotation.RequiresApi
import java.time.Instant
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

@RequiresApi(34)
internal object HealthExport {
  fun workout(context:Context,id:String,name:String,start:Long,end:Long,duration:Long,pauses:String) {
    require(id.isNotBlank() && end>start)
    val manager=requireNotNull(context.getSystemService(HealthConnectManager::class.java)) { "Health Connect is unavailable on this device." }
    val meta=Metadata.Builder().setClientRecordId("gymflow-"+id).setClientRecordVersion(1).setRecordingMethod(Metadata.RECORDING_METHOD_ACTIVELY_RECORDED).build()
    val intervals=org.json.JSONArray(pauses)
    val segments=mutableListOf<ExerciseSegment>()
    var lastEnd=start
    for(i in 0 until intervals.length()){
      val item=intervals.getJSONObject(i)
      val from=item.getLong("started")
      val until=item.getLong("ended")
      require(from>=lastEnd && until>from && until<=end) { "Invalid workout pause interval." }
      segments.add(ExerciseSegment.Builder(Instant.ofEpochMilli(from),Instant.ofEpochMilli(until),ExerciseSegmentType.EXERCISE_SEGMENT_TYPE_PAUSE).build())
      lastEnd=until
    }
    val activeSeconds=duration.coerceIn(0L,end-start)/1000
    val session=ExerciseSessionRecord.Builder(meta,Instant.ofEpochMilli(start),Instant.ofEpochMilli(end),ExerciseSessionType.EXERCISE_SESSION_TYPE_OTHER_WORKOUT).setTitle(name).setNotes("Recorded active time: "+activeSeconds+" seconds").setSegments(segments).build()
    val response=CompletableFuture<Unit>()
    manager.insertRecords(listOf(session),context.mainExecutor,object:OutcomeReceiver<InsertRecordsResponse,HealthConnectException>{
      override fun onResult(result:InsertRecordsResponse){response.complete(Unit)}
      override fun onError(error:HealthConnectException){response.completeExceptionally(error)}
    })
    response.get(30,TimeUnit.SECONDS)
  }
}

class HealthRationaleActivity:Activity(){
  override fun onCreate(savedInstanceState:Bundle?){
    super.onCreate(savedInstanceState)
    val pad=(24*resources.displayMetrics.density).toInt()
    setContentView(TextView(this).apply {
      setPadding(pad,pad,pad,pad);textSize=18f
      text="GymFlow workout exports\n\nWhen you select a finished workout, GymFlow can add its title and start and end times to Health Connect. Connected fitness apps can access this record with the permissions you give them. GymFlow requests write access only. You can revoke access or remove an exported session in Health Connect settings."
    })
  }
}
