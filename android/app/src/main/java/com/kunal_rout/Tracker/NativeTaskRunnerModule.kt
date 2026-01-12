package com.kunal_rout.Tracker

import android.util.Log
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactMethod
import com.nativetaskrunner.NativeTaskRunnerSpec


class NativeTaskRunnerModule(private val reactContext: ReactApplicationContext) : NativeTaskRunnerSpec(reactContext) {

    override fun getName() = NAME
    private val TAG = "NativeTaskRunnerModule"

    companion object {
        const val NAME = "NativeTaskRunner"
    }

    @ReactMethod
    override fun startService() {
        Log.d(TAG, "startService called")
        val serviceIntent = Intent(reactContext, ForegroundHeadlessService::class.java).apply {
            action = "START_FOREGROUND"
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            reactContext.startForegroundService(serviceIntent)
        } else {
            reactContext.startService(serviceIntent)
        }
    }

    @ReactMethod
    override fun stopService() {
        Log.d(TAG, "stopService called")
        val serviceIntent = Intent(reactContext, ForegroundHeadlessService::class.java).apply {
            action = "STOP_FOREGROUND"
        }

        reactContext.stopService(serviceIntent)
    }
}