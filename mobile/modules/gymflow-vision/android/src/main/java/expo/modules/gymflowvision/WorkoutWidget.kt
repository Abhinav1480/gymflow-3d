package expo.modules.gymflowvision

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.widget.RemoteViews
import org.json.JSONObject
import java.security.KeyStore
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

class WorkoutWidget: AppWidgetProvider() {
  companion object {
    private const val alias = "gymflow.widget.plan"
    private fun key():SecretKey {
      val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
      val existing = store.getKey(alias,null) as? SecretKey
      if (existing != null) return existing
      val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore")
      gen.init(KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
      return gen.generateKey()
    }
    @Synchronized
    fun sync(context:Context, json:String) {
      val prefs = context.getSharedPreferences(alias,Context.MODE_PRIVATE)
      if (json.isEmpty()) prefs.edit().clear().apply()
      else {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE,key()) }
        val data = cipher.doFinal(json.toByteArray(Charsets.UTF_8))
        prefs.edit().putString("iv",Base64.encodeToString(cipher.iv,Base64.NO_WRAP)).putString("plan",Base64.encodeToString(data,Base64.NO_WRAP)).apply()
      }
      val manager=AppWidgetManager.getInstance(context)
      val ids=manager.getAppWidgetIds(ComponentName(context, WorkoutWidget::class.java))
      if (ids.isNotEmpty()) WorkoutWidget().onUpdate(context, manager, ids)
    }
    private fun read(context:Context):JSONObject? = runCatching {
      val prefs=context.getSharedPreferences(alias,Context.MODE_PRIVATE)
      val encrypted=prefs.getString("plan",null) ?: return null
      val iv=Base64.decode(prefs.getString("iv",""),Base64.NO_WRAP)
      val cipher=Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE,key(),GCMParameterSpec(128,iv)) }
      JSONObject(String(cipher.doFinal(Base64.decode(encrypted,Base64.NO_WRAP)),Charsets.UTF_8))
    }.getOrNull()
  }
  override fun onUpdate(context:Context, manager:AppWidgetManager, ids:IntArray) {
    val data=read(context)
    val now=Calendar.getInstance()
    val date=SimpleDateFormat("yyyy-MM-dd",Locale.US).format(now.time)
    val weekday=now.get(Calendar.DAY_OF_WEEK)-1
    val plan=data?.optJSONObject("exceptions")?.optJSONObject(date) ?: data?.optJSONArray("week")?.optJSONObject(weekday)
    val views=RemoteViews(context.packageName,R.layout.gymflow_widget)
    if(plan!=null){
      val count=plan.optInt("count")
      views.setTextViewText(R.id.gymflow_widget_header,"GYMFLOW   /   "+SimpleDateFormat("EEE d MMM",Locale.getDefault()).format(now.time).uppercase(Locale.getDefault()))
      views.setTextViewText(R.id.gymflow_widget_title,plan.optString("name"))
      views.setTextViewText(R.id.gymflow_widget_detail,if(count==0)"Recovery day · Open journal" else "$count exercises · Open journal")
    }
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { intent ->
      views.setOnClickPendingIntent(R.id.gymflow_widget_surface,PendingIntent.getActivity(context,71,intent,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    }
    for(id in ids)manager.updateAppWidget(id,views)
  }
}
