/* Product facts are separate from the numerical model. Reviewed 12 November 2026. */
const WatchCatalog = {
  "fitbit": {
    "name": "Fitbit Charge 4",
    "shape": "band",
    "sensing": "Optical wrist heart-rate sensing.",
    "specs": "Original paired treadmill recordings are included.",
    "limit": "Measured residuals available for stable rest, walking and running; exercise stages are pooled.",
    "source": "https://doi.org/10.3390/s22010060"
  },
  "xiaomi": {
    "name": "Xiaomi Mi Band 5",
    "shape": "band",
    "sensing": "Optical wrist heart-rate sensing.",
    "specs": "Original paired treadmill recordings are included.",
    "limit": "Measured residuals available for stable rest, walking and running; exercise stages are pooled.",
    "source": "https://doi.org/10.5281/zenodo.5075267"
  },
  "apple": {
    "name": "Apple Watch SE",
    "shape": "square",
    "sensing": "Optical wrist heart-rate sensing.",
    "specs": "Appearance retained from v0.3; generation not specified.",
    "limit": "No SE generation-specific calibration is included.",
    "source": "https://support.apple.com/en-us/120277"
  },
  "garmin": {
    "name": "Garmin Forerunner 55",
    "shape": "round",
    "sensing": "Wrist heart-rate monitoring.",
    "specs": "Appearance retained from v0.3.",
    "limit": "No paired Forerunner 55 recordings are included.",
    "source": "https://www.garmin.com/en-GB/p/741137"
  },
  "apple11": {
    "name": "Apple Watch Series 11",
    "shape": "square",
    "sensing": "Third-generation optical heart sensor; separate electrical heart sensor.",
    "specs": "S10 dual-core processor; 64 GB storage; accelerometer and gyroscope.",
    "limit": "Specifications explain the hardware, not its exercise error distribution.",
    "source": "https://support.apple.com/en-bh/125093"
  },
  "samsung": {
    "name": "Samsung Galaxy Watch8",
    "shape": "round",
    "sensing": "BioActive: optical, electrical and bioimpedance sensing.",
    "specs": "Exynos W1000; 2 GB memory; 32 GB storage for standard Watch8.",
    "limit": "GalaxyPPG uses Watch5, so its results cannot calibrate Watch8.",
    "source": "https://news.samsung.com/uk/samsung-galaxy-watch8-series-ultra-comfort-from-sleep-to-workout"
  },
  "pixel": {
    "name": "Google Pixel Watch 2",
    "shape": "round",
    "sensing": "10 optical channels; published 15-layer neural network, approximately 300,000 parameters.",
    "specs": "Published processing description: one heart-rate output per second.",
    "limit": "Manufacturer paper reports exercise 95% agreement limits −10.34 to +8.66 BPM. These are study agreement limits, not a personalised prediction range.",
    "source": "https://research.google/pubs/pixel-watch-robust-heart-rate-sensing-from-multipath-ppg-and-on-device-deep-learning-trained-on-10000-hours-of-free-living-and-fitness-data/"
  },
  "charge6": {
    "name": "Fitbit Charge 6",
    "shape": "band",
    "sensing": "Optical HR, accelerometer, red/infrared SpO₂ sensors and separate electrical sensors.",
    "specs": "Stores HR every second during exercise and every five seconds otherwise; this is not the optical sample rate.",
    "limit": "Published study evidence is shown below; no Charge 6 recordings are fitted here.",
    "source": "https://store.google.com/product/fitbit_charge_6_specs?hl=en-US"
  },
  "venu": {
    "name": "Garmin Venu 4",
    "shape": "round",
    "sensing": "Garmin Elevate wrist heart-rate sensor.",
    "specs": "Official specifications identify the sensor family.",
    "limit": "Vivoactive 5 / Vivosmart 5 study results do not establish Venu 4 accuracy.",
    "source": "https://www.garmin.com.sg/products/wearables/venu-4-45-black/"
  },
  "huawei": {
    "name": "Huawei Watch GT 6",
    "shape": "round",
    "sensing": "Optical HR, motion and temperature sensors.",
    "specs": "46 mm and 41 mm versions have different case sizes and wrist-fit ranges.",
    "limit": "Older GT-series validation cannot be treated as GT 6 calibration.",
    "source": "https://consumer.huawei.com/sa-en/wearables/watch-gt6/specs/"
  },
  "band10": {
    "name": "Xiaomi Smart Band 10",
    "shape": "band",
    "sensing": "Optical HR/oximeter, accelerometer and gyroscope.",
    "specs": "Standard body: 15.95 g without strap; 233 mAh battery.",
    "limit": "Mi Band 5 data cannot be reassigned to Smart Band 10.",
    "source": "https://www.mi.com/uk/product/xiaomi-smart-band-10/specs/"
  },
  "amazfit": {
    "name": "Amazfit Balance 2",
    "shape": "round",
    "sensing": "BioTracker 6.0 PPG: five photodiodes and two LEDs.",
    "specs": "43 g without strap; 658 mAh battery.",
    "limit": "LED and detector counts alone cannot establish accuracy.",
    "source": "https://us.amazfit.com/products/balance-2"
  },
  "polar": {
    "name": "Polar Vantage M3",
    "shape": "round",
    "sensing": "Fourth-generation optical HR; separate ECG, SpO₂ and skin-temperature sensors.",
    "specs": "275 MHz CPU; 37 MB memory; 32 GB storage.",
    "limit": "Ignite 3 / Pacer study results do not calibrate Vantage M3.",
    "source": "https://www.polar.com/uk-en/vantage/m3"
  },
  "coros": {
    "name": "COROS PACE Pro",
    "shape": "round",
    "sensing": "Optical HR and SpO₂ monitoring.",
    "specs": "Manufacturer identifies the Ambiq Apollo510 processor.",
    "limit": "No matched exercise recordings for this model are included.",
    "source": "https://coros.com/uk/pacepro"
  },
  "suunto": {
    "name": "Suunto Race S",
    "shape": "round",
    "sensing": "Integrated optical wrist heart-rate monitoring.",
    "specs": "Steel version: 45 × 45 × 11.4 mm; 60 g.",
    "limit": "Physical specifications do not determine an error range.",
    "source": "https://www.suunto.com/Products/sports-watches/suunto-race-s/suunto-race-s-all-black/?epslanguage=en"
  },
  "withings": {
    "name": "Withings ScanWatch 2",
    "shape": "round",
    "sensing": "Multi-wavelength PPG: four wavelengths and 16 channels.",
    "specs": "Multi-channel optical sensor differs from the original ScanWatch.",
    "limit": "Do not transfer original ScanWatch validation to this generation.",
    "source": "https://media.withings.com/press/press-releases/scanwatch-gen-2/withings-scanwatch-gen-2-PR-UK.pdf"
  },
  "oneplus": {
    "name": "OnePlus Watch 3",
    "shape": "round",
    "sensing": "Optical HR, pulse oximeter, temperature and movement sensors.",
    "specs": "Snapdragon W5 + BES2800BP; 32 GB storage. Standard Watch 3, not the 43 mm variant.",
    "limit": "No model-specific exercise error distribution is fitted here.",
    "source": "https://www.oneplus.com/us/oneplus-watch-3/specs"
  },
  "cmf": {
    "name": "CMF Watch 3 Pro",
    "shape": "round",
    "sensing": "Manufacturer announcement describes a four-channel HR sensor.",
    "specs": "Supports exercise and daily heart-rate monitoring.",
    "limit": "Four channels are a hardware claim, not an accuracy score.",
    "source": "https://nothing.community/d/37556-cmf-watch-3-pro-move-smart"
  },
  "generic": {
    "name": "Generic round watch",
    "shape": "round",
    "sensing": "Illustration of optical wrist sensing.",
    "specs": "No commercial product specifications.",
    "limit": "All numerical disturbances are explicit engineering assumptions.",
    "source": null
  }
};
if (typeof module !== "undefined") module.exports = WatchCatalog;
