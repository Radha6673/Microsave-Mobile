export type AppLanguage = "en" | "hi";

export const TRANSLATIONS = {
  en: {
    tabHome: "Home",
    tabGoals: "Goals",
    tabGrow: "Grow",
    tabActivity: "Activity",
    tabProfile: "Profile",

    greetingPrefix: "Namaste",
    vaultTitle: "MicroSave Vault",
    totalMicroSavings: "Total Micro-Savings",
    savedToday: "Saved today",
    addMoney: "Add Money",
    withdraw: "Withdraw",
    oneTapDailySave: "1-Tap Daily Save",
    instantDeposit: "Instant deposit",
    yourSavingsGoals: "Your Savings Goals",
    manage: "Manage",
    recentActivity: "Recent Activity",
    seeAll: "See All",
    milestonesUnlocked: "Milestones Unlocked",

    goalsTitle: "Savings Goals",
    goalsSubtitle: "Track milestones & projected dates",
    newGoal: "New Goal",
    createGoal: "Create Goal",
    editGoal: "Edit Goal",
    saveChanges: "Save Changes",
    pauseGoal: "Pause Goal",
    resumeGoal: "Resume Goal",
    archiveGoal: "Archive Goal",
    restoreGoal: "Restore Goal",
    defaultGoal: "Default Goal",

    growTitle: "Grow & Automate",
    growSubtitle: "Build wealth effortlessly on autopilot",

    activityTitle: "Activity & Badges",
    activitySubtitle: "Ledger history and unlocked milestones",
    transactions: "Transactions",
    milestones: "Milestones",

    profileTitle: "Profile & Settings",
    profileSubtitle: "Account & daily nudges",
    personalDetails: "Personal Details",
    displayName: "Display Name",
    appLanguage: "App Language",
    dailyReminder: "Daily Savings Reminder",
    dailyReminderSub: "Gentle nudge to protect your daily streak",
    reminderTimeLabel: "Preferred Reminder Time",
    savePreferences: "Save Preferences",
    signOut: "Sign Out",

    saveMoneyTitle: "Save Money",
    withdrawMoneyTitle: "Withdraw Savings",
    depositTab: "Deposit",
    withdrawTab: "Withdraw",
  },
  hi: {
    tabHome: "होम",
    tabGoals: "लक्ष्य",
    tabGrow: "ग्रो",
    tabActivity: "गतिविधि",
    tabProfile: "प्रोफ़ाइल",

    greetingPrefix: "नमस्ते",
    vaultTitle: "MicroSave वॉल्ट",
    totalMicroSavings: "कुल माइक्रो-बचत",
    savedToday: "आज की बचत",
    addMoney: "पैसे जोड़ें",
    withdraw: "निकालें",
    oneTapDailySave: "1-टैप दैनिक बचत",
    instantDeposit: "तुरंत जमा",
    yourSavingsGoals: "आपके बचत लक्ष्य",
    manage: "प्रबंधित करें",
    recentActivity: "हाल की गतिविधि",
    seeAll: "सभी देखें",
    milestonesUnlocked: "अनलॉक माइलस्टोन",

    goalsTitle: "बचत लक्ष्य",
    goalsSubtitle: "माइलस्टोन और अनुमानित तिथि ट्रैक करें",
    newGoal: "नया लक्ष्य",
    createGoal: "लक्ष्य बनाएं",
    editGoal: "लक्ष्य संपादित करें",
    saveChanges: "बदलाव सहेजें",
    pauseGoal: "लक्ष्य रोकें",
    resumeGoal: "लक्ष्य फिर शुरू करें",
    archiveGoal: "आर्काइव करें",
    restoreGoal: "वापस सक्रिय करें",
    defaultGoal: "डिफ़ॉल्ट लक्ष्य",

    growTitle: "ग्रो और ऑटोमेट",
    growSubtitle: "ऑटोपायलट पर आसानी से बचत बढ़ाएं",

    activityTitle: "गतिविधि और बैज",
    activitySubtitle: "लेन-देन और माइलस्टोन बैज",
    transactions: "लेन-देन",
    milestones: "माइलस्टोन",

    profileTitle: "प्रोफ़ाइल और सेटिंग्स",
    profileSubtitle: "खाता और दैनिक रिमाइंडर",
    personalDetails: "व्यक्तिगत विवरण",
    displayName: "नाम",
    appLanguage: "ऐप भाषा",
    dailyReminder: "दैनिक बचत रिमाइंडर",
    dailyReminderSub: "अपनी स्ट्रीक बनाए रखने के लिए समय पर सूचना",
    reminderTimeLabel: "रिमाइंडर का समय",
    savePreferences: "सेटिंग्स सहेजें",
    signOut: "साइन आउट",

    saveMoneyTitle: "पैसे बचाएं",
    withdrawMoneyTitle: "बचत निकालें",
    depositTab: "जमा करें",
    withdrawTab: "निकालें",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export function translate(
  lang: string | undefined,
  key: TranslationKey
): string {
  const normalized: AppLanguage = lang === "hi" ? "hi" : "en";
  return TRANSLATIONS[normalized][key] ?? TRANSLATIONS.en[key];
}
