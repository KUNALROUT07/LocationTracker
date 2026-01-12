package com.kunal_rout.Tracker;


import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.util.Log;

import android.service.notification.StatusBarNotification; // for notification re-push

import androidx.core.app.NotificationCompat;

import com.facebook.react.HeadlessJsTaskService;

import java.util.concurrent.TimeUnit;

public class ForegroundHeadlessService extends Service {

    private static final String TAG = "ForegroundHeadlessService";
    private static final String CHANNEL_ID = "location_channel";
    private static final int NOTIFICATION_ID = 1001;

    private Handler handler = new Handler();

    private Runnable runnableCode = new Runnable() {
        @Override
        public void run() {
            Context context = getApplicationContext();

            // Start GeolocationHeadlessTask
            Intent headlessTaskIntent = new Intent(context, GeolocationHeadlessTask.class);
            context.startService(headlessTaskIntent);

            // Acquire wake lock
            HeadlessJsTaskService.acquireWakeLockNow(context);

            // Schedule next execution
            handler.postDelayed(this, 15000);
        }
    };



    // NEW: Runnable to monitor and re-push notification every 1 mins
    private Runnable notificationMonitorRunnable = new Runnable() {
        @Override
        public void run() {
            NotificationManager notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
//            boolean isNotificationVisible = false;
//
//            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
//                StatusBarNotification[] activeNotifications = notificationManager.getActiveNotifications();
//                for (StatusBarNotification sbn : activeNotifications) {
//                    if (sbn.getId() == NOTIFICATION_ID) {
//                        isNotificationVisible = true;
//                        break;
//                    }
//                }
//            }
//
//            if (!isNotificationVisible) {
//                Log.d(TAG, "Notification not found - re-pushing");
//                notificationManager.notify(NOTIFICATION_ID, createNotification());
//            } else {
//                Log.d(TAG, "Notification is active");
//            }
            notificationManager.notify(NOTIFICATION_ID, createNotification());

            handler.postDelayed(this, TimeUnit.MINUTES.toMillis(5));
        }
    };


    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        this.handler.removeCallbacks(this.runnableCode); // Stop runnable execution
        handler.removeCallbacks(notificationMonitorRunnable);  // Stop monitoring
    }


    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null && intent.getAction().equals("START_FOREGROUND")) {
            Log.d(TAG, "Starting foreground headless service");
            startForeground(NOTIFICATION_ID, createNotification());

            // Start headlessJS Task that is going to access location
//            Intent headlessIntent = new Intent(getApplicationContext(), GeolocationHeadlessTask.class);
//            getApplicationContext().startService(headlessIntent);
            this.handler.post(this.runnableCode);
            handler.post(notificationMonitorRunnable); // Start notification monitor

        } else if (intent != null && intent.getAction() != null && intent.getAction().equals("STOP_FOREGROUND")) {
            Log.d(TAG, "Stopping foreground headless service");
            stopForeground(true);
            stopSelf();

            handler.removeCallbacks(notificationMonitorRunnable); // Stop monitor
        }
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "POC Location Gather Service",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(channel);
        }
    }


    private Notification createNotification() {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, notificationIntent, PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Location Gather")
                .setContentText("Background location is active")
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentIntent(pendingIntent)
                .setOngoing(true) // This makes it non-dismissible
                .setPriority(NotificationCompat.PRIORITY_LOW) // Optional: Ensures visibility
                .setAutoCancel(false)  // prevent dismissal on tap
                .build();
    }
}
