# XIOS/3 — deployment

Deploying an application on CloudBackend PaaS and elsewhere: the deploy wizard, pipelines and stages, the login application, users, any web server, Android.

7 topics from the published XIOS/3 documentation, generated on 2026-12-10. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [Application Deployment](#application-deployment)
- [Creating and Managing Users](#creating-and-managing-users)
- [Deploying an Android Application](#deploying-an-android-application)
- [Deploying on any WebServer](#deploying-on-any-webserver)
- [Deploying an iOS Application](#deploying-an-ios-application)
- [Login Application](#login-application)
- [Managing Deployments](#managing-deployments)

## Application Deployment

This section will go through everything necessary regarding deploying a XIOS/3 application: from doing the actual deployment in the web UI and moving it forward through the deployment pipeline, to adding and editing a login page and allowing for external user creation.

We will go through the basics below, and you may read more about each step in their own sections. You may also try it practically in our [deploy tutorial](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/tutorials/tutorials/application-deployment).

> **Note:** **Custom domain DNS:** to connect your own domain to a deployment, add an `A` record for it pointing to `83.140.241.4` at your DNS provider. Connecting the domain is covered in the [Managing Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/managing-deployments) section.

> **Note:** This is the quickest way to deploy an application using CloudBackend. You may of course deploy your XIOS/3 application on any backend or webserver of your choice.

#### Deploying an Application

In the CloudBackend PaaS an application is deployed from its project. The app is the folder under `Development` in the project's database that holds the [application manifest](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-packaging/overall-structure), named `index.xml`. `Validate` in the project's `Development` tab checks the app's applications, views and processes first.

`Deployments` in the left menu shows a board with a lane for each project, and a project's own `Deployments` tab shows the same board for that project only. A card moves from left to right through five columns: `My Code` (your own copy of the code), `Private Preview` (your copy running on an address only you can sign in to), `Project` (the project's code in its `Development` folder), `Test` (frozen versions being tested) and `Live` (the versions your users see). `Test as` on the Project card freezes the project as the next version and puts it in Test, and `Make Live` on a Test card puts that version live.

Each Test and Live version, and each Private Preview, is published on its own address with a random name; `Copy Link` on the card copies it. More information about managing deployments can be found [here](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/managing-deployments).

> **Note:** A deployed application is accessible from anyone on the Internet, so give it a login screen when it holds anything private. A version in Test or Live is locked: it can be read and removed, but nobody can write to it without first changing its rights.

#### Adding Login Screen

To enable you to quickly deploy a fully functional application you may also add a customizable login screen to show before your application is launched. In the project's `Development` tab, `Add login screen...` opens the `Login Configurator`, which writes the login screen into the app's `index.xml`, so it comes with the code into every version you deploy. `Edit login screen...` changes it. You can also add a login screen manually by editing your application manifest. Explained below and [here](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/login-application).

Clients are used to distinguish between different user bases or application areas, for instance web, mobile or IoT solutions, and give you statistics about your users per client. The `client` element of the login screen names the client a deployment uses. Read more about Clients here.

#### Adding Login Screen Manually

You may also customize your login screen already in the application manifest before deploying. This requires four simple steps:

1. Declare the `xlink` namespace in the `application` tag using: `xmlns:xlink="http://www.w3.org/1999/xlink"`
2. Add `xlink:actuate="onRequest"` in both your application's `process` and [`view`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/components/view) elements
3. Add this `process` element before your application's main `process` element: `<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>`
4. Add a [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element within your application manifest, as this is where you will make the most basic settings for your login.

Step four can be omitted if you just want a default login screen. More information about customizing your login screen can be found [here](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/login-application).

#### User Creation and Management

External users can create accounts, and recover their passwords, from the login screen. To send them your own mails through your own mail host, set up the CRM module of CloudBackend. More information about how this is done can be found here.

To enable user creation and password recovery you just add [`create`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/create) and `reset` elements within your [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element in the application manifest. The text you write in this element will be the text shown for each link on the login page.

More information about user creation and management can be found [here](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/creating-and-managing-users).



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment>*

---

## Creating and Managing Users

In order for your external users to create accounts on your application, and for them to reset / recover any forgotten passwords, you just add [`create`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/create) and `reset` elements within your [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element in the application manifest. Adding one or both of these elements will show the corresponding link on the login page, omitting one or both will not show that link. The text you write within the element will be the text shown on the login page, for example `<create>Create User</create>` will enable user creation and show the text *Create User* for the link on the login page.

> **Note:** To send the mails of account creation and password recovery through your own mail host, set up the CRM module of CloudBackend. More information about how this is done can be found here.

#### How Users are Created

When an external user wants to create an account using the create account page of the login screen they will fill in the necessary information in the UI, such as desired username, password and email. The application will automatically check credentials, for example so that there are no existing users with that name or email, and if everything is good create the user and send an email for them to verify.

#### Managing Users

Users created through the login screen will appear in the [Identities tab](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment). This is also where you will do most of the user management.

#### Password Recovery

Built into the service is also ways for users to recover and reset lost passwords. Clicking the link for password reset (if enabled) on the login page of your application opens the password reset page, where the user enters the email they sign in with. An email with a link to reset the password is then sent, and the link opens the page where the new password is entered.

To enable password recovery just add the `reset` element within your [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element in the application manifest. The text you write within the element will be the text shown on the login page, for example `<reset>Forgot password?</reset>` will enable password reset and show the text *Forgot password?* for the link on the login page. If this element is omitted, there will be no password reset link in the login page UI.

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/creating-and-managing-users>*

---

## Deploying an Android Application

After deploying an application, your users can access it using the provided url or the domain set by you. However, they can only access it through the browser. This tutorial will change that, by integrating the webpage into a `WebView` in an Android Application.

#### Getting started

To get started with this tutorial, we need a few things.

1. Firstly, we need a deployed application, a Test or Live version on the Deployments board. You can follow the [deploy tutorial](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/tutorials/tutorials/application-deployment) tutorial to get one.
2. Then, we need an IDE for creating the android application. You can get Android Studio [here](https://developer.android.com/studio).

For more information about how to install Android Studio, you can follow Google's tutorial on it [here](https://developer.android.com/codelabs/basic-android-kotlin-compose-install-android-studio#0). For the tutorial, Android Studio Panda 1 Patch 1 (Released February 13, 2026) was used on Windows 11.

#### Android Studio

These are the steps required to create an Android Studio project and the code needed to launch your xios application.

1. Start Android Studio and create an `Empty Views Activity`.
2. Give the application a name and select the Language `Kotlin`. (This can be set to `Java` but the code will be slightly different).
3. Create the project and wait a while while `Gradle` finishes initializing and building. This can take a while so be patient.

#### ApplicationManifest

The first thing we need to do is address the application manifest. In Android development, the application manifest (`AndroidManifest.xml`) is a required XML file that provides essential metadata about the app to the Android operating system, build tools, and the Google Play Store. It serves as a blueprint that declares the app's components (like activities and services), required permissions, and hardware or software requirements needed for the app to function. It can be found at `app/manifests/AndroidManifest.xml`.

For this we need to add a permission to use the internet. It is a line of code which declares that the application requires full network access, granting it the necessary permission to open network sockets and exchange data with the internet.

**Enable internet access in the application manifest**

```java
<uses-permission android:name="android.permission.INTERNET" />
```

**Full Application Manifest**

**ApplicationManifest.xml**

```java
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
  xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.INTERNET" />

  <application
      android:allowBackup="true"
      android:dataExtractionRules="@xml/data_extraction_rules"
      android:fullBackupContent="@xml/backup_rules"
      android:icon="@mipmap/ic_launcher"
      android:label="@string/app_name"
      android:roundIcon="@mipmap/ic_launcher_round"
      android:supportsRtl="true"
      android:theme="@style/Theme.MyApplication">
      <activity
          android:name=".MainActivity"
          android:exported="true">
          <intent-filter>
              <action android:name="android.intent.action.MAIN" />
              <category android:name="android.intent.category.LAUNCHER" />
          </intent-filter>
      </activity>
  </application>
</manifest>
```

#### Layout

Next up, we need to specify what we want the app to render. This is done with layout files. Layout files are XML-based documents located in the `res/layout` directory that define the visual structure and UI components of an app's user interface, such as buttons, text fields, and images. They separate the presentation layer from the `Java` or `Kotlin` logic, allowing you to build responsive designs that automatically adapt to different screen sizes and orientations.

XIOS is a type of web application. Therefore we want to render the webpage that XIOS creates. This is done with a [WebView](https://developer.android.com/develop/ui/views/layout/webapps/embed-web-content-in-app). A `WebView` is a specialized view component that allows you to display interactive web content or entire websites directly within your Android application's layout. It essentially acts as an embedded browser window, using the underlying Chromium engine to render HTML, CSS, and JavaScript.

The template we chose when creating this project created the files we need to get started. You can navigate to `app/res/layout/activity_main.xml`. Creating a `WebView` is fairly straightforward. We simply define the `WebView` component and specify the width and height.

**Defining the WebView**

```xml
<WebView
  android:id="@+id/myWebView"
  android:layout_width="match_parent"
  android:layout_height="match_parent" />
```

**Full Layout File**

**ApplicationManifest.xml**

```java
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
  xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.INTERNET" />

  <application
      android:allowBackup="true"
      android:dataExtractionRules="@xml/data_extraction_rules"
      android:fullBackupContent="@xml/backup_rules"
      android:icon="@mipmap/ic_launcher"
      android:label="@string/app_name"
      android:roundIcon="@mipmap/ic_launcher_round"
      android:supportsRtl="true"
      android:theme="@style/Theme.MyApplication">
      <activity
          android:name=".MainActivity"
          android:exported="true">
          <intent-filter>
              <action android:name="android.intent.action.MAIN" />
              <category android:name="android.intent.category.LAUNCHER" />
          </intent-filter>
      </activity>
  </application>
</manifest>
```

#### Kotlin

Like with the layout, Android Studio has supplied us with a `MainActivity.kt` file for our `Kotlin` code. `MainActivity.kt` is the controller where you write the code that makes your app actually do things, like responding to clicks or fetching data. It links your logic to the visual layout by "inflating" the XML file and managing the Activity's lifecycle states.

We need to add some imports and code to make our android app load our deployed application. The supplied `MainActivity.kt` file should look something like this:

**Defining the WebView**

```java
package com.example.myapplication

import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContentView(R.layout.activity_main)
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main)) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }
    }
}
```

To start, we need to get the `WebView` and give it access to run javascript and use DOM Storage. Then we define the url to the deployment (`Copy Link` on the deployment's card copies it) and some final code to handle back button presses since the default behavior is to exit the application. Simply add the code below underneath of `ViewCompat.setOnApplyWindowInsetsListener`.

**Defining the WebView**

```java
package com.example.myapplication

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.activity.OnBackPressedCallback

class MainActivity : AppCompatActivity() {

    private lateinit var myWebView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContentView(R.layout.activity_main)

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main)) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }

        myWebView = findViewById(R.id.myWebView)
        myWebView.settings.javaScriptEnabled = true
        myWebView.settings.domStorageEnabled = true
        myWebView.webViewClient = object : WebViewClient() {
            override fun onReceivedError(
                view: WebView?,
                errorCode: Int,
                description: String?,
                failingUrl: String?
            ) {
                println("WebView Error: $description")
            }
        }
        myWebView.loadUrl("https://mydeployment.cloudbackend.cloud")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (myWebView.canGoBack()) {
                    myWebView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }
}
```

**MainActivity.kt - Code Explanation**

**Line 1 - 11**
Package declaration and imports of necessary Android libraries, including `WebView` components and back-button handling utilities.
**Line 13**
Defines the `MainActivity` class and declares a `myWebView` variable using `lateinit` so it can be accessed by multiple functions later.
**Line 18 - 21**
The `onCreate` function initializes the activity, enables edge-to-edge display, and links the `Kotlin` code to the `activity_main` XML layout.
**Line 23 - 27**
Sets up a listener to adjust the UI padding automatically, ensuring content isn't hidden behind system bars like the status or navigation bars.
**Line 29 - 32**
Locates the `WebView` in the layout by its ID and enables JavaScript and DOM storage so modern web apps can run correctly.
**Line 32 - 41**
Attaches a `WebViewClient` to handle page navigation and overrides the error function to print any loading failures to the developer console.
**Line 42**
Tells the `WebView` to load the specific web address provided in the string. `Copy Link` on the deployment's card copies this URL.
**Line 44 - 53**
Registers a custom back-button handler that checks if the `WebView` has internal history to go back to; if not, it allows the app to close normally.

You can now test this by creating an emulated android device which you can read about [here](https://developer.android.com/studio/run/managing-avds), and pressing run or debug. You should be able to see your deployed application running on the emulated android device. The image below show the application running on the Android emulator.


When done with the app and deployment, you can follow [this](https://developer.android.com/studio/publish) tutorial by Google to publish it.

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/deploying-on-android>*

---

## Deploying on any WebServer

> **Note:** This requires a downloaded version of XIOS/3. Please contact XIOS/3 for more information.

XIOS/3 is loaded and initialized in multiple steps to support a distributed and flexible architecture. The first step is an HTML file that sets up the initial loading conditions for the environment, both in terms of fundamentals, such as what the home domain name should be and if HTTP or HTTPS is used, but also to give the developer the final say in how XIOS/3 is loaded.

In the HTML page the boot parameters for XIOS/3 is defined in the JavaScript object "boot". Then, when all deployment specific additions are made, XIOS/3 bootloader is loaded into the page. It will load and start XIOS/3 according to the boot object.

### HTML Loading Page

Minimally the HTML loading page only needs to load the boot loader, and it will default to load the shell application.

**Minimal HTML loading page**

```xml
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body style="overflow: hidden;">
    <script src="/xios/boot.js" charset="utf-8"></script>
  </body>
</html>
```

Every deployment of actual code projects requires at least that XIOS/3 is given an application to start executing, instead of loading the shell application. This is controlled by the startup member of the boot object. To load the example startup process "xios/config/startup.xml", add the following script element to the HTML header.

**Define boot and load startup**

```xml
<script>
var boot = {
  startup : "/xios/config/startup.xml"
};
</script>
```

The "xios/config/startup.xml" document accomplish two things. It defines a new protocol in XIOS/3 under the name "https" using the HTTPS protocol module. This allows you to load data using https://-URLS within XIOS/3. Having done that it starts the shell application "xios/apps/shell/shell.xml".

What should go into the startup document depends on your project. If you are making a stand alone application, you can point XIOS/3 startup sequence to the main document directly. If you want to separate the XIOS/3 environment and the applications running within it, it could make sense to limit the start script to initialization and then hand over to external applications or another loader.

**startup.xml**

```xml
<process>
  <step id="start" name="Start Shell">
    <operation name="channel">
      <name>https</name>
      <title>HTTPS</title>
      <protocol>HTTPS</protocol>
    </operation>
    <operation name="open" value="xios://apps/shell/shell.xml"/>
  </step>
</process>
```

When deploying using CloudBackend infrastucture it is possible to lock a deployment to a specific version of XIOS/3 to avoid any regressions or changes in functionality. This is achieved by declaring the location of the XIOS/3 runtime in the boot object and setting the path to the boot script to match.

**Minimal HTML loading page**

```xml
<html>
  <head>
    <meta charset="utf-8" />
    <script>
var boot = {
  runtime : "/xios_v2026.1.0",
  startup : "myApplication.xml",
};
    </script>
  </head>
  <body style="overflow: hidden;">
    <script src="/xios_v2026.1.0/boot.js" charset="utf-8"></script>
  </body>
</html>
```

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/deploying-on-any-webserver>*

---

## Deploying an iOS Application

In this tutorial, you will:

1. Create a basic iOS app in Xcode
2. Embed your deployed web app inside a WKWebView
3. Launch it in the iOS Simulator

After deploying an application, your users can access it using the provided url or the domain set by you. However, they can only access it through the browser. This tutorial will change that, by integrating the webpage into a `WebView` in an iOS Application.

#### Getting started

To get started with this tutorial, we need a few things.

1. Firstly, we need a deployed application, a Test or Live version on the Deployments board. You can follow the [deploy tutorial](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/tutorials/tutorials/application-deployment) tutorial to get one.
2. For making iOS applications you are required to have a MacBook as they are the only ones to be able to build for the Apple ecosystem.
3. Then, we need an IDE for creating the iOS application. You can get Xcode [here](https://apps.apple.com/us/app/xcode/id497799835?mt=12).

For more information about how to install Xcode, you can follow Apple's tutorial on it [here](https://developer.apple.com/documentation/xcode). For the tutorial, Xcode 26.3 (Released February 26, 2026) was used on macOS Tahoe.

#### Xcode

These are the steps required to create an Xcode project and the code needed to launch your xios application.

1. Start Xcode and choose `Create New Project`.
2. Choose iOS - App for the template and click `Next`.
3. Give it a name and choose the Interface to be `Storyboard` and Language `Swift`

If you followed the steps correctly you will see these files in your project navigator.


#### Swift

When you have created the project correctly, you can see a few important files created. The one we will change is called SceneDelegate. The SceneDelegate is responsible for managing your app's UI lifecycle. It is where the main window is created and where you define which ViewController is shown when the app launches. This is one of the two files we will edit.

#### WebViewController

To create our WebView, which you can read more about [here](https://developer.apple.com/documentation/webkit/wkwebview). Create a new swift file in your project and name it `WebViewController.swift`. This will act as our view to hold the WebView. Then you need to enter the code we need to get the app to display our content.

**Defining the WebView**

```swift
import UIKit
import WebKit

class WebViewController: UIViewController, WKUIDelegate {

  var webView: WKWebView!

  override func loadView() {
      let webConfiguration = WKWebViewConfiguration()
      webView = WKWebView(frame: .zero, configuration: webConfiguration)
      webView.uiDelegate = self
      view = webView
  }

  override func viewDidLoad() {
      super.viewDidLoad()

      if let myURL = URL(string: "https://mydeployment.cloudbackend.cloud") {
          let myRequest = URLRequest(url: myURL)
          webView.load(myRequest)
      }
  }
}
```

**WebViewController.swift - Code Explanation**

**Line 1 - 2**
Imports `UIKit` for core iOS UI components like `UIViewController`, and `WebKit` for using `WKWebView` to display web content inside the app.

**Line 4**
Declares the `WebViewController` class, which inherits from `UIViewController` and conforms to `WKUIDelegate` so it can handle JavaScript alerts, pop-ups, and other UI-related web events.

**Line 6**
Defines a `WKWebView` variable named `webView`. The exclamation mark (`!`) means it will be initialized later but is expected to always have a value after setup.

**Line 8 - 13**
Overrides `loadView()` to create the interface programmatically instead of using a Storyboard. It creates a `WKWebViewConfiguration`, initializes the `WKWebView` with that configuration, assigns the controller as its `uiDelegate`, and sets the web view as the main view of this controller.

**Line 15 - 16**
Overrides `viewDidLoad()` and calls `super.viewDidLoad()` to ensure the default setup from `UIViewController` runs properly.

**Line 18 - 21**
Safely creates a `URL` from the given string using optional binding. If successful, it builds a `URLRequest` and tells the `webView` to load the webpage, which displays the site inside the app.

#### SceneDelegate

Now we need to connect our new `WebViewController` code to our `SceneDelegate` file. To do this, open the `SceneDelegate` file and find the `scene` function. This will be replaced with the following code:

**Defining the WebView**

```swift
func scene(_ scene: UIScene,
          willConnectTo session: UISceneSession,
          options connectionOptions: UIScene.ConnectionOptions) {

  guard let windowScene = scene as? UIWindowScene else { return }

  let window = UIWindow(windowScene: windowScene)
  window.rootViewController = WebViewController()
  self.window = window
  window.makeKeyAndVisible()
}
```

Without this code, your app would still try to load the default Storyboard interface.

**SceneDelegate.swift - Code Explanation**

**Line 1 - 3**
Defines the `scene(_:willConnectTo:options:)` method, which is called when the app's scene is first created and attached to the system. This is where you set up the initial UI for that scene.

**Line 5**
Uses a `guard` statement to safely cast the incoming `UIScene` to a `UIWindowScene`. If the cast fails, the function exits early because a window cannot be created without a valid window scene.

**Line 7**
Creates a new `UIWindow` object and attaches it to the valid `UIWindowScene`, which represents the app's visible interface on screen.

**Line 8**
Sets the window's `rootViewController` to a new instance of `WebViewController`, making it the first screen shown when the app launches.

**Line 9**
Assigns the created window to the SceneDelegate's `window` property so it is retained and managed properly.

**Line 10**
Calls `makeKeyAndVisible()` to display the window and make it the main window that receives user input.

#### Test the Application

When you have added the code, you can now run the application using the iOS Simulator. You can read more about the simulator [here](https://developer.apple.com/documentation/xcode/running-your-app-in-simulator-or-on-a-device).

1. Select a simulator device (for example, iPhone 17 Pro) from the device dropdown in Xcode.
2. Press the ▶ Run button at the top of Xcode to build and launch the app.
3. Wait for the iOS Simulator to start and install the app automatically.
4. Verify that your deployed web application loads correctly inside the app.

If everything is configured correctly, your web application should now display inside the WebView.

The image below shows a currency converting app running on the emulated iPhone 17 Pro.



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/deploying-on-ios>*

---

## Login Application

In the project's `Development` tab of the CloudBackend PaaS, `Add login screen...` opens the Login Configurator, which adds a login screen to your application. It writes the necessary elements into your application manifest, `index.xml`, and `Edit login screen...` changes them later. If you wish to edit the elements directly in the application manifest this can easily be done by following the steps below.

If you wish to customize the login screen directly in your application manifest you need to do these four simple steps:

1. Declare the `xlink` namespace in the `application` tag using: `xmlns:xlink="http://www.w3.org/1999/xlink"`
2. Add `xlink:actuate="onRequest"` in both your application's `process` and [`view`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/components/view) elements
3. Add this `process` element before your application's main `process` element: `<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>`
4. Add a [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element within your application manifest, as this is where you will make the most basic settings for your login.

The first three steps are quite straight-forward. Below we will address how to easily customize your login page using settings in a [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element in your application manifest, as well as how to customize it even further by editing the login application itself (only recommended for experienced XIOS/3 users).

#### Login Settings

To quickly customize the most visible parts of the login screen you just have to make adjustments to the [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element in your application manifest. This includes setting your own logo, background image or color, texts, and whether or not to allow user creation and password recovery. Below is an example of how this `login` element can look, so you can copy it into your own code, with an explanation of each element below the code.

**Login Settings Element**

```xml
<login session="true">
  <background>https://www.xios3.com/files/junglewebbg.png</background>
  <logo>https://www.xios3.com/files/logoxiosv2b.png</logo>
  <buttonColor>#1d6fc4</buttonColor>
  <linkColor>#1d6fc4</linkColor>
  <title>My XIOS/3 Application</title>
  <description>Please sign in using your credentials.</description>
  <button>Sign in</button>
  <copyright>Copyright © 2026 XIOS/3 AB, All rights reserved.</copyright>
  <createPrompt>New here?</createPrompt>
  <create>Create an Account</create>
  <reset>Forgot your password?</reset>
  <support>support@example.com</support>
  <client>webClient</client>
  <eula>false</eula>
  <signup>
    <title>Create your account</title>
    <description>Fill in your details to get started.</description>
    <button>Create Account</button>
    <names>true</names>
    <country>false</country>
    <username>true</username>
    <repeat>true</repeat>
  </signup>
  <recovery>
    <title>Reset your password</title>
    <description>Enter the email you sign in with and we'll send you a reset link.</description>
    <button>Send Reset Link</button>
  </recovery>
</login>
```

Explanation:

- `session`: `true` lets a stored session sign the user in again without showing the login screen; `false` asks for the credentials every time.
- `background`: The background of every page. Can be set as a URL to an externally accessible image, the name (with file ending) of an image uploaded into the selected Deployment's container, or a `#000000` to `#ffffff` color. (Setting two colors separated by a comma (,) will create a bottom-up gradient between the first and second color.) Everything that sits directly on the background, the logo and the copyright line, is readable on light and dark colors alike, so there is nothing else to set.
- `logo`: The logo shown above the card on every page. Can be set as a URL to an externally accessible image, or the name (with file ending) of an image uploaded into the selected Deployment's container.
- `buttonColor`: A hex color that fills the buttons on every page. Omit it for the default blue.
- `linkColor`: A hex color for the links on every page. Omit it to use the button color.
- `title`: The title of the sign in card. Often the title of the application, or company name.
- `description`: The text shown below the title, such as description of the application or a prompt to the user.
- [`button`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/components/button): The text of the sign in button. Defaults to `Sign in`.
- `copyright`: Copyright text shown at the bottom of every page.
- `createPrompt`: Text shown before the create account link, such as `New here?`.
- [`create`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/create): Sets text shown for opening the create account page. If this element is omitted the page cannot be reached.
- `reset`: Sets text shown for opening the password reset page. If this element is omitted the page cannot be reached.
- `support`: An email address, shown as a `Contact us` link on the sign in page and after a password reset request.
- `client`: Sets which of your defined Clients this deployment will use for gathering metrics. This will not be visible on the login screen.
- [`tenant`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/tenant): The tenant to sign in to, when it is not given in the address (`?tenant=`).
- [`view`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/components/view): A sign in view of your own instead of the built-in one, as an address or a path relative to the application document.
- `project`: The group id of the app's project. A user who creates an account on the login screen joins the project in the same step, as its join rules allow: as a member, with a join request, or not at all when the project is closed, in which case the account is not created either. An id that is not a project of the tenant, for instance a deleted project or an app deployed on another tenant, refuses every sign-up, and the create account page says sign-up is not set up for the app. Omit it to join none.
- `eula`: `true` makes the create account page require acceptance of the end-user license agreement.
- `signup`: The create account page: its `title`, `description` and `button`, and whether to ask for first and last `names`, for a `country`, for a `username` (when `false`, the email address becomes the username) and to `repeat` the password. Passwords must be at least 16 characters.
- `recovery`: The `title`, `description` and `button` of the page that sends the password reset email.
- `newPassword`: The `title`, `description` and `button` of the page the reset email links to, where the new password is entered.
- `verify`: The `title`, `description` and `button` of the page an email verification link opens, once the email is verified. Defaults: `Your email is verified`, `You can now sign in to your account.` and `Sign in`. A tenant with its own mail host can send its own verification mail: an email rule with the `createVerificationLink` action whose link is the app's address with `?verify={$action:createVerificationLink/verificationLink/@code}`. The page verifies the email, or says that the link can't be used (already used or not valid) or that it should be tried again later. `required`=`true` (or `1`) makes the app require a verified email, which the API itself doesn't: a sign in with an email that isn't verified ends the session and comes back to the sign in page, which shows the `pending` text (default `Please verify your email first. Check your inbox for the link.`). Before the session ends, the login application asks for a new link (`sendVerificationCode`), and when the API accepts it, the page adds the `resent` text (default `We sent you a new link.`). The API fires the tenant's `sendVerificationCode` event without a project, so the new link is mailed only when the tenant has an email rule on that event. After creating an account the page shows that text instead of saying the user can sign in. Without it, an unverified user signs in as before.

An image of the login screen with this example code can be seen below.

> **Note:** To send your own designed e-mail through your own mail host during end user creation and password recovery, set up a mail host and the mails in the CRM module of CloudBackend. More information about how this is done can be found here.


#### Customizing Login Further

For experienced XIOS/3 users there is also the possibility to customize the entire login application: the views under `xios/apps/login/views`, the page processes under `xios/apps/login/processes` (`signin.xml`, `signup.xml`, `recovery.xml`, `verify.xml`) and the login process `xios/apps/login.xml` that opens the channel and starts the application.

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/login-application>*

---

## Managing Deployments

Deploy a project to make it available on its own address or domain. `Deployments` in the left menu of the CloudBackend PaaS shows a board with a lane for each project, and a project's own `Deployments` tab shows the same board for that project only. Each lane has five columns, and a card moves from left to right as the work goes from your own copy to what your users see:

- `My Code`: your own copy of the project's code, in your `home://Applications`. Only you see it.
- `Private Preview`: your copy running on an address only you can sign in to.
- `Project`: the project's main version, the code in its `Development` folder that everyone in the project works on. It is code, not published.
- `Test`: frozen versions being tested, each on its own address.
- `Live`: tested versions your users see, with the project's domains.

#### Moving a Card

Drag a card to another column, or click it and use the buttons under it. A click selects the card and opens `Properties`, with its version, address, history and files.

- `Copy to My Code` on the Project card, or dragging it to `My Code`, makes your own copy.
- `Private Preview` on your copy runs it on your private address; `Stop Preview` takes that address down.
- `Replace Project`, from your copy or your preview, replaces the project's code with yours.
- `Test as` on the Project card freezes the project as the next version and puts it in Test.
- `Make Live` on a Test card puts that same version live; nothing is copied again.

Versions are numbered `major.minor`. Each version sent to Test takes the next minor number; `New Major Version` on the Project card starts the next major. As you test a version, mark its Test card with `Mark as Verified`, `Mark as Broken` or `Mark as Unchecked`.

#### Addresses and Domains

Each Test and Live version, and each Private Preview, is published on its own address with a random name, so it cannot be guessed or worked out from another one. `Copy Link` copies it. The address uses the project's group id:

**Test or Live version**

```console
https://[tenant]-[groupId]-[random name].cloudbackend.cloud
```

To use your own domain, add an `A` record for it pointing to `83.140.241.4` at your DNS provider, then use `Connect Domain` on a Live card. `Move Domain Here` moves a domain to another Live version, and `Disconnect Domain` takes it off.

#### Going Back and Removing

Older versions of a Live card are listed under `Versions` in `Properties`; select one and press `Restore This Version` to make it live again. `Remove from Test` and `Remove from Live` take a version's address offline and then take the card off the board. The code each version was frozen from is kept in the project's database, under `Deployments/Code`.

#### Customizing Login Screen

The login screen comes with the code. In the project's `Development` tab, `Add login screen...` opens the `Login Configurator`, and `Edit login screen...` changes a login screen the app already has. It writes the [`login`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/reference/operations/login) element of the app's `index.xml`, described in [Login Application](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/login-application). The configurator has the tabs `Branding` (logo, background, button and link colors, copyright and support email, shared by every page), `Sign In`, `Sign Up`, `Password Reset` and `Verify`, one per page of the login flow. Optional fields that are left empty will not show in the login screen, titles and buttons fall back to their default text, and changes only take effect when you press `Save`. `Preview...` shows the login screen, and `Remove login screen` takes it out of the app again.

**Show EULA on user creation**: when this box is checked, anyone creating an account through your login screen must accept an end-user license agreement before the account is created. This shows the standard CloudBackend sub-user EULA, or your tenant's own custom EULA if one has been created.

The full description of the board is found in the Deployments help of the CloudBackend PaaS.

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/xios3/docs/guides/application-deployment/managing-deployments>*

---
