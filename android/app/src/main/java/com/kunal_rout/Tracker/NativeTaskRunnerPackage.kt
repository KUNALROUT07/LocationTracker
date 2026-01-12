package com.kunal_rout.Tracker

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class NativeTaskRunnerPackage : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == NativeTaskRunnerModule.NAME) {
            NativeTaskRunnerModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
        // ReactModuleInfo ---> (_name: kotlin.String, _className: kotlin.String, _canOverrideExistingModule: kotlin.Boolean, _needsEagerInit: kotlin.Boolean, isCxxModule: kotlin.Boolean, isTurboModule: kotlin.Boolean)
        mapOf(
            NativeTaskRunnerModule.NAME to ReactModuleInfo(
                name = NativeTaskRunnerModule.NAME,
                className = NativeTaskRunnerModule.NAME,
                canOverrideExistingModule = false,
                needsEagerInit = false,
                isCxxModule = false,
                isTurboModule = true
            )
        )
    }
}