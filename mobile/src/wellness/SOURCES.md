# Nutrition and camera data

The offline food catalog contains a subset of the USDA Agricultural Research Service Standard Reference Legacy, April 2018 dataset. Each record retains its FoodData Central ID and source link. Values represent edible portions per 100 g and distinguish raw, cooked and packaged forms. Protein, carbohydrate, fat and fiber use grams. Calcium, iron and vitamin C use milligrams. Missing values are unknown. USDA food composition data are public-domain US government data. [USDA downloadable datasets](https://fdc.nal.usda.gov/download-datasets/)

The one packaged paneer entry uses the maker's stated protein and fat values per 50 g, scaled to 100 g. Other nutrients are unavailable. [Amul product information](https://shop.amul.com/en/product/amul-high-protein-paneer-400-g-or-pack-of-24)

Idli, dosa and sambar entries are ingredient estimates from USDA ingredient weights divided by the indicated finished weight. Their ingredient lists are shown in the portion editor. The dish varies with ingredients, retained moisture and cooking oil. The recipe builder accepts the user's weighed ingredients and actual finished yield.

Barcode lookup submits the product code to Open Food Facts over HTTPS. Each saved product retains its attribution and source link. No product photos are copied. Open Food Facts database records are available under ODbL 1.0 and individual database contents under the Database Contents License. [Open Food Facts terms](https://world.openfoodfacts.org/terms-of-use)

Android ships Google's bundled ML Kit image labeling and pose detection libraries. The Android SDK license and Google's API terms apply. Apple platforms use the system Vision framework. [ML Kit terms](https://developers.google.com/ml-kit/terms) · [Apple Vision](https://developer.apple.com/documentation/vision)

Camera access is requested interactively. For analysis, a temporary Expo Camera JPEG is processed locally and deleted when the analysis returns or fails. GymFlow does not save videos or gallery images. Pose landmarks and food candidate labels live only in component memory. Barcode lookup requires a connection. Pose and food analysis require the installed native app. General-purpose food classification supports a limited set of candidates, which users must confirm. It cannot estimate portion mass. Rep counts depend on camera angle, landmark visibility and capture rate. Field validation and clinician review are outstanding.

Wellness reminders are scheduled locally through Expo Notifications. Reminder permission is requested when the user enables a category. Quiet-hour reminders are suppressed. App notification delivery depends on operating-system permissions and power management.


When a saved workout day changes, GymFlow reconciles its reminders with the weekday plan and dated exceptions. A weekday with a date-specific override uses dated notifications for a rolling seven-week window to respect the iOS pending-notification limit. The window refreshes when GymFlow opens or returns to the foreground.

The Android home screen widget shows the routine name and exercise count for the local calendar date and opens GymFlow when tapped. Its small schedule cache is encrypted with an Android Keystore key and cleared when a profile is removed. Add it from the launcher widget picker.

Connected fitness export is opt-in for each session. On Android 14 and later, Health Connect receives the selected workout's name, start/end times, active duration note and any recorded pause segments. On iPhone, HealthKit receives the start/end and active duration. Stable record identifiers prevent duplicate workouts on retry. Users manage sharing with wearable apps and delete exported records in system health settings. No read access to a wearable or health store is requested.
