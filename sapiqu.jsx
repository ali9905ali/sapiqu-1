```react
import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, Target, BookOpen, BarChart2, Settings, 
  CheckCircle2, Circle, Flame, Leaf, Moon, Sun, 
  Heart, Share2, Award, Zap, ChevronRight,
  Shield, Trees, Sprout, TreePine, CheckSquare,
  Star, Quote, Activity, Compass, Clock, MapPin,
  Bell, Volume2, Cloud, Type, User, Search, Bookmark,
  ChevronLeft, Loader2
} from 'lucide-react';

// ==========================================
// 1. البيانات والإعدادات الثابتة
// ==========================================
const MECCA_LAT = 21.422487;
const MECCA_LNG = 39.826206;

const CONTENT = {
  normal: { ayah: "وَسَارِعُوا إِلَىٰ مَغْفِرَةٍ مِّن رَّبِّكُمْ", deed: "تصدق بابتسامة في وجه من تقابله اليوم، أو اتصل برحمك." },
  ramadan: { ayah: "شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ", deed: "فطّر صائماً اليوم ولو بشق تمرة، وحافظ على السحور." }
};

// خريطة السور وبداية صفحاتها لتسهيل البحث
const SURAHS = [
  { id: 1, name: "الفاتحة", page: 1 }, { id: 2, name: "البقرة", page: 2 }, { id: 3, name: "آل عمران", page: 50 },
  { id: 4, name: "النساء", page: 77 }, { id: 5, name: "المائدة", page: 106 }, { id: 6, name: "الأنعام", page: 128 },
  { id: 18, name: "الكهف", page: 293 }, { id: 36, name: "يس", page: 440 }, { id: 55, name: "الرحمن", page: 531 },
  { id: 56, name: "الواقعة", page: 534 }, { id: 67, name: "الملك", page: 562 }, { id: 114, name: "الناس", page: 604 }
]; // (تم اختصار القائمة للبرمجة، لكن البحث برقم الصفحة يغطي كل شيء)

const ACHIEVEMENTS = [
  { id: 1, title: 'البداية المباركة', desc: 'أكملت أول يوم', icon: <Sprout className="text-emerald-500" size={24} /> },
  { id: 2, title: 'أسبوع متصل', desc: '7 أيام من الاستمرارية', icon: <Flame className="text-orange-500" size={24} /> },
  { id: 3, title: 'غرس الجنة', desc: 'نمت شجرتك للمستوى المتقدم', icon: <TreePine className="text-green-600" size={24} /> },
  { id: 4, title: 'نور الصدور', desc: 'قرأت 50 صفحة', icon: <BookOpen className="text-amber-500" size={24} /> },
  { id: 5, title: 'خبيئة السر', desc: 'سجلت صدقات خفية', icon: <Heart className="text-red-400" size={24} /> },
];

// ==========================================
// 2. التطبيق الرئيسي (SabiquApp)
// ==========================================
export default function SabiquApp() {
  // --- States ---
  const [userProfile, setUserProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [appSettings, setAppSettings] = useState({
    ramadanMode: false, notifications: true, soundEffects: true, quranFontSize: 'medium', locationEnabled: false
  });
  
  const [userData, setUserData] = useState({
    streak: 0, treeScore: 0, quranPagesRead: 0, 
    tasks: [], history: [], hiddenCharity: 0
  });

  const [location, setLocation] = useState(null);
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [showCompass, setShowCompass] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [qiblaBearing, setQiblaBearing] = useState(0);

  const isRamadan = appSettings.ramadanMode;

  // --- تهيئة البيانات ---
  useEffect(() => {
    const savedProfile = localStorage.getItem('sabiqu_gold_profile');
    const savedData = localStorage.getItem('sabiqu_gold_data');
    const savedSettings = localStorage.getItem('sabiqu_gold_settings');

    if (savedProfile) setUserProfile(JSON.parse(savedProfile));
    if (savedData) setUserData(JSON.parse(savedData));
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      setAppSettings(parsed);
      if (parsed.locationEnabled) fetchLocationAndPrayers();
    }
  }, []);

  // حفظ التلقائي
  useEffect(() => {
    if (userProfile) {
      localStorage.setItem('sabiqu_gold_profile', JSON.stringify(userProfile));
      localStorage.setItem('sabiqu_gold_data', JSON.stringify(userData));
      localStorage.setItem('sabiqu_gold_settings', JSON.stringify(appSettings));
    }
  }, [userProfile, userData, appSettings]);

  // --- دوال الموقع والصلاة ---
  const fetchLocationAndPrayers = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lng: longitude });
        setAppSettings(prev => ({ ...prev, locationEnabled: true }));

        const lat1 = latitude * (Math.PI / 180), lng1 = longitude * (Math.PI / 180);
        const lat2 = MECCA_LAT * (Math.PI / 180), lng2 = MECCA_LNG * (Math.PI / 180);
        const y = Math.sin(lng2 - lng1) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
        setQiblaBearing((Math.atan2(y, x) * (180 / Math.PI) + 360) % 360);

        try {
          const date = new Date();
          const res = await fetch(`https://api.aladhan.com/v1/timings/${date.getDate()}-${date.getMonth()+1}-${date.getFullYear()}?latitude=${latitude}&longitude=${longitude}&method=4`);
          const data = await res.json();
          setPrayerTimes(data.data.timings);
        } catch (e) {}
      });
    }
  };

  const startCompass = () => {
    setShowCompass(true);
    const handler = (e) => setDeviceHeading(e.webkitCompassHeading || Math.abs(e.alpha - 360));
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(state => { if (state === 'granted') window.addEventListener('deviceorientation', handler); });
    } else { window.addEventListener('deviceorientationabsolute', handler); }
  };

  // --- دوال المهام والحساب ---
  const handleOnboarding = (data) => {
    setUserProfile(data);
    const level = data.level;
    let newTasks = [
      { id: 't1', title: 'صلاة الفجر في وقتها', done: false },
      { id: 't2', title: 'أذكار الصباح والمساء', done: false },
    ];
    if (level === 'مبتدئ') {
      newTasks.push({ id: 't3', title: 'الصلوات الخمس', done: false }, { id: 't4', title: 'ورد قرآني (صفحتين)', done: false });
    } else if (level === 'متوسط') {
      newTasks.push({ id: 't5', title: 'السنن الرواتب (12 ركعة)', done: false }, { id: 't6', title: 'ورد استغفار (100 مرة)', done: false });
    } else {
      newTasks.push({ id: 't7', title: 'قيام الليل (أقله الوتر)', done: false }, { id: 't8', title: 'قراءة جزء قرآن', done: false });
    }
    
    // بيانات وهمية للإحصائيات
    const hist = [];
    for(let i=6; i>=0; i--) {
      let d = new Date(); d.setDate(d.getDate() - i);
      hist.push({ date: d.toLocaleDateString('en-US', {weekday: 'short'}), score: Math.floor(Math.random() * 80) + 20 });
    }

    setUserData({ streak: 1, treeScore: 0, quranPagesRead: 0, tasks: newTasks, history: hist, hiddenCharity: 0 });
  };

  const toggleTask = (taskId) => {
    if(appSettings.soundEffects) {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.1);
    }
    const updated = userData.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t);
    const isDone = updated.find(t => t.id === taskId).done;
    setUserData(prev => ({ ...prev, tasks: updated, treeScore: isDone ? prev.treeScore + 5 : prev.treeScore - 5 }));
  };

  const handleHiddenCharity = () => {
    setUserData(prev => ({ ...prev, hiddenCharity: prev.hiddenCharity + 1, treeScore: prev.treeScore + 10 }));
  };

  // --- التصميم اللوني (Themes) ---
  const theme = {
    bg: isRamadan ? 'bg-slate-950' : 'bg-slate-50',
    text: isRamadan ? 'text-slate-100' : 'text-slate-800',
    textMuted: isRamadan ? 'text-slate-400' : 'text-slate-500',
    card: isRamadan ? 'bg-slate-900/80 backdrop-blur-2xl border-slate-800/50' : 'bg-white/90 backdrop-blur-2xl border-white',
    primary: isRamadan ? 'bg-indigo-600' : 'bg-emerald-600',
    primaryText: isRamadan ? 'text-indigo-400' : 'text-emerald-600',
    gradient: isRamadan ? 'from-indigo-900 via-purple-900 to-slate-900' : 'from-emerald-500 via-teal-600 to-emerald-800',
    glass: isRamadan ? 'bg-slate-900/40 border-slate-700/50' : 'bg-white/40 border-white/60',
  };

  if (!userProfile) return <OnboardingScreen onComplete={handleOnboarding} theme={theme} />;

  const completedCount = userData.tasks.filter(t => t.done).length;
  const progressPercent = Math.round((completedCount / userData.tasks.length) * 100) || 0;

  // ==========================================
  // شاشات التبويبات
  // ==========================================

  const renderHome = () => (
    <div className="animate-fade-in space-y-6 pb-24">
      {/* 1. قسم المواقيت الزجاجي */}
      <div className={`p-5 rounded-3xl ${theme.card} border shadow-lg shadow-slate-200/20 dark:shadow-none relative overflow-hidden`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className={`font-bold flex items-center gap-2 ${theme.text}`}>
            <Clock size={18} className={theme.primaryText}/> مواقيت الصلاة
          </h3>
          {!prayerTimes && (
            <button onClick={fetchLocationAndPrayers} className={`text-xs font-bold px-3 py-1.5 rounded-full ${theme.primary} text-white shadow-md`}>
              تفعيل الموقع
            </button>
          )}
        </div>
        {prayerTimes ? (
          <div className="flex justify-between items-center overflow-x-auto gap-2 pb-1 hide-scrollbar">
            {['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((p, i) => (
              <div key={p} className={`flex flex-col items-center min-w-[60px] p-2.5 rounded-2xl transition-all ${i===2 ? `${theme.primary} text-white shadow-lg transform scale-105` : `bg-slate-100/50 dark:bg-slate-800/50 ${theme.text}`}`}>
                <span className="text-[11px] font-bold mb-1">{p === 'Fajr' ? 'الفجر' : p === 'Sunrise' ? 'الشروق' : p === 'Dhuhr' ? 'الظهر' : p === 'Asr' ? 'العصر' : p === 'Maghrib' ? 'المغرب' : 'العشاء'}</span>
                <span className="text-xs font-black">{prayerTimes[p]}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className={`text-xs ${theme.textMuted} text-center py-2`}>قم بتفعيل الموقع لعرض المواقيت بدقة حسب مدينتك.</p>
        )}
      </div>

      {/* 2. بطاقة الإنجاز الخرافية */}
      <div className={`p-6 rounded-3xl bg-gradient-to-br ${theme.gradient} text-white shadow-2xl relative overflow-hidden group`}>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/arabesque.png')] opacity-10 mix-blend-overlay"></div>
        {isRamadan && <Moon className="absolute -right-6 -top-6 text-amber-300/20" size={150} />}
        
        <div className="flex justify-between items-center relative z-10">
          <div>
            <h2 className="text-lg font-bold mb-1 opacity-90 drop-shadow-md">إنجازك اليوم</h2>
            <div className="text-6xl font-black mb-2 tracking-tighter drop-shadow-lg">{progressPercent}%</div>
            <p className="text-sm font-medium opacity-90 flex items-center gap-1">
              <Activity size={14}/> أكملت {completedCount} من {userData.tasks.length} أوراد
            </p>
          </div>
          <div className="relative transform group-hover:scale-105 transition-transform duration-500">
            <svg width="110" height="110" className="transform -rotate-90 drop-shadow-xl">
              <circle cx="55" cy="55" r="45" stroke="rgba(255,255,255,0.15)" strokeWidth="10" fill="none" />
              <circle cx="55" cy="55" r="45" stroke={isRamadan ? "#fcd34d" : "#ffffff"} strokeWidth="10" fill="none" 
                      strokeDasharray="282.6" strokeDashoffset={282.6 - (progressPercent/100)*282.6} 
                      strokeLinecap="round" style={{transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)'}} />
            </svg>
          </div>
        </div>
      </div>

      {/* 3. رفيق سابقوا */}
      <div className={`p-5 rounded-3xl ${theme.card} border shadow-sm`}>
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-2 rounded-xl bg-gradient-to-br ${theme.gradient} text-white`}><Quote size={18} /></div>
          <h3 className={`font-bold text-lg ${theme.text}`}>إضاءة اليوم</h3>
        </div>
        <div className="space-y-3">
          <p className={`text-[15px] leading-loose ${theme.text} font-medium border-r-4 ${theme.primaryText.replace('text-', 'border-')} pr-3`}>
            "{isRamadan ? CONTENT.ramadan.ayah : CONTENT.normal.ayah}"
          </p>
          <div className="h-px w-full bg-slate-100 dark:bg-slate-800"></div>
          <p className={`text-sm leading-relaxed ${theme.textMuted} pr-3`}>
            <span className="font-bold text-amber-500">عمل مقترح: </span>
            {isRamadan ? CONTENT.ramadan.deed : CONTENT.normal.deed}
          </p>
        </div>
      </div>

      {/* 4. المهام (الأوراد) */}
      <div>
        <h3 className={`font-bold text-lg ${theme.text} mb-3 flex items-center gap-2`}>
          <Target size={20} className={theme.primaryText}/> {isRamadan ? 'أوراد الصائم' : 'أوراد اليوم'}
        </h3>
        <div className="space-y-3">
          {userData.tasks.map(task => (
            <div key={task.id} onClick={() => toggleTask(task.id)}
              className={`flex items-center gap-4 p-4 rounded-2xl border cursor-pointer transition-all duration-300 ${
                task.done ? `${isRamadan ? 'bg-indigo-900/30' : 'bg-emerald-50/80'} border-transparent shadow-inner` : `${theme.card} hover:shadow-md hover:border-emerald-200/50`
              }`}>
              <div className="transform transition-transform active:scale-75">
                {task.done ? <CheckCircle2 className={theme.primaryText} size={26} /> : <Circle className={theme.textMuted} size={26} />}
              </div>
              <span className={`font-bold text-[15px] transition-all ${task.done ? 'line-through opacity-50' : theme.text}`}>{task.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. الصدقة الخفية */}
      <div onClick={handleHiddenCharity} className={`p-6 rounded-3xl ${isRamadan ? 'bg-indigo-900/40 border-indigo-500/30' : 'bg-amber-50 border-amber-100'} border cursor-pointer hover:-translate-y-1 transition-all text-center group`}>
        <div className="mx-auto w-14 h-14 bg-white/80 rounded-2xl flex items-center justify-center mb-3 shadow-sm rotate-3 group-hover:rotate-6 transition-transform">
          <Heart className={isRamadan ? "text-indigo-400" : "text-amber-500"} size={28} fill="currentColor" />
        </div>
        <h3 className={`font-bold text-lg ${isRamadan ? 'text-indigo-300' : 'text-amber-600'} mb-1`}>خبيئة السر</h3>
        <p className={`text-xs ${isRamadan ? 'text-indigo-200/70' : 'text-amber-700/70'} leading-relaxed`}>اضغط هنا لتسجيل صدقة خفية. بينك وبين الله فقط.</p>
      </div>
    </div>
  );

  const renderChallenges = () => (
    <div className="animate-fade-in space-y-6 pb-24">
      <div className="text-center py-6">
        <div className={`mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br ${theme.gradient} flex items-center justify-center mb-4 shadow-xl rotate-3`}>
          <Award className="text-white" size={36} />
        </div>
        <h2 className={`text-2xl font-black ${theme.text}`}>التحديات والمنافسة</h2>
        <p className={`text-sm ${theme.textMuted} mt-1`}>"وفي ذلك فليتنافس المتنافسون"</p>
      </div>

      <div className={`p-6 rounded-3xl ${theme.card} shadow-sm border`}>
        <div className="flex items-center gap-3 mb-5">
          <Zap className="text-orange-500" size={24} />
          <h3 className={`font-bold text-lg ${theme.text}`}>تحديات أسبوعية</h3>
        </div>
        <div className="space-y-3">
          {(isRamadan 
            ? ['ختم القرآن في 10 أيام', 'إطعام مسكين هذا الأسبوع', 'قيام ساعة كاملة متصلة'] 
            : ['صيام الإثنين والخميس', 'قراءة سورة الكهف', 'عيادة مريض']
          ).map((item, i) => (
            <div key={i} className={`flex items-start gap-3 p-4 rounded-2xl ${theme.glass}`}>
               <CheckSquare className={`flex-shrink-0 mt-0.5 ${theme.textMuted}`} size={20} />
               <span className={`text-[15px] font-bold ${theme.text}`}>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={`p-6 rounded-3xl border ${isRamadan ? 'bg-indigo-900/30 border-indigo-500/30' : 'bg-emerald-50 border-emerald-100'} shadow-sm`}>
        <div className="flex items-center gap-3 mb-5">
          {isRamadan ? <Moon className="text-amber-400" size={24} fill="currentColor" /> : <Sun className="text-amber-500" size={24} fill="currentColor" />}
          <h3 className={`font-bold text-lg ${isRamadan ? 'text-indigo-100' : 'text-emerald-900'}`}>{isRamadan ? 'نفحات رمضانية' : 'أعمال كالجبال'}</h3>
        </div>
        <div className="space-y-3">
          {(isRamadan 
            ? ['الاعتكاف في العشر الأواخر', 'إدراك ليلة القدر', 'عمرة في رمضان'] 
            : ['كفالة يتيم', 'المساهمة في بناء مسجد', 'حفظ الأربعين النووية']
          ).map((item, i) => (
            <div key={i} className={`flex items-start gap-3 p-4 rounded-2xl bg-white/40 dark:bg-black/20 border-transparent`}>
               <CheckSquare className={`flex-shrink-0 mt-0.5 opacity-60 ${theme.text}`} size={20} />
               <span className={`text-[15px] font-bold ${theme.text}`}>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderStats = () => (
    <div className="animate-fade-in space-y-6 pb-24">
      <div className="text-center py-4">
        <h2 className={`text-2xl font-black ${theme.text}`}>إحصائياتك الشاملة</h2>
      </div>

      {/* المخطط البياني للأداء الأسبوعي */}
      <div className={`p-6 rounded-3xl ${theme.card} shadow-sm border`}>
        <h3 className={`font-bold mb-6 ${theme.text}`}>أداء آخر 7 أيام</h3>
        <div className="h-40 flex items-end justify-between gap-2">
          {userData.history.map((day, i) => (
            <div key={i} className="flex flex-col items-center w-full group">
              <div className={`w-full relative flex justify-center items-end h-32 rounded-t-lg overflow-hidden ${theme.glass}`}>
                <div className={`w-full rounded-t-lg transition-all duration-1000 bg-gradient-to-t ${theme.gradient}`} style={{ height: `${day.score}%` }}></div>
                <div className="absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">{day.score}%</div>
              </div>
              <span className={`text-[10px] font-bold mt-2 ${theme.textMuted}`}>{day.date}</span>
            </div>
          ))}
        </div>
      </div>

      {/* شجرة الحسنات السرية */}
      <div className={`p-8 rounded-3xl bg-gradient-to-t ${isRamadan ? 'from-indigo-900/40' : 'from-emerald-50'} border ${theme.border} text-center relative overflow-hidden`}>
        <h3 className={`font-bold text-xl mb-2 ${theme.text}`}>شجرة الطاعات</h3>
        <p className={`text-xs ${theme.textMuted} mb-6`}>تنمو بصمت ولا يعلم أجرها إلا الله</p>
        <div className="flex justify-center my-4 relative z-10 transform hover:scale-110 transition-transform duration-700">
          {userData.treeScore < 20 ? <Sprout size={100} className="text-emerald-400" /> : 
           userData.treeScore < 50 ? <TreePine size={120} className="text-emerald-500" /> : 
           <Trees size={150} className={isRamadan ? "text-indigo-400" : "text-emerald-600"} />}
        </div>
        <div className={`mt-4 inline-block px-6 py-2 rounded-full text-sm font-bold shadow-md ${theme.card} ${theme.primaryText}`}>
          {userData.treeScore < 20 ? 'بذرة خير' : userData.treeScore < 50 ? 'نبتة يافعة' : 'بستان الإيمان'}
        </div>
      </div>

      {/* الأوسمة */}
      <div>
        <h3 className={`font-bold text-lg ${theme.text} mb-4 flex items-center gap-2`}><Award size={20}/> أوسمة الالتزام</h3>
        <div className="grid grid-cols-2 gap-4">
          {ACHIEVEMENTS.map(ach => {
            const isAchieved = ach.id === 1 ? true : ach.id === 2 ? userData.streak >= 7 : ach.id === 3 ? userData.treeScore >= 50 : ach.id === 4 ? userData.quranPagesRead >= 50 : userData.hiddenCharity > 0;
            return (
              <div key={ach.id} className={`p-4 rounded-3xl border transition-all ${isAchieved ? `${theme.card} shadow-sm` : `bg-transparent border-dashed border-slate-300 dark:border-slate-700 opacity-40 grayscale`}`}>
                <div className="mb-3">{ach.icon}</div>
                <h4 className={`text-[14px] font-bold ${theme.text} mb-1`}>{ach.title}</h4>
                <p className={`text-[11px] ${theme.textMuted}`}>{ach.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="animate-fade-in space-y-6 pb-24">
      <div className="text-center py-6">
        <div className="mx-auto w-24 h-24 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-4xl font-black text-slate-500 shadow-inner mb-4">
          {userProfile.name.charAt(0)}
        </div>
        <h2 className={`text-2xl font-black ${theme.text}`}>{userProfile.name}</h2>
        <p className={`text-sm font-bold ${theme.primaryText} mt-1`}>المستوى: {userProfile.level}</p>
      </div>

      <div className={`rounded-3xl ${theme.card} border overflow-hidden shadow-sm`}>
        <SettingRow icon={<Moon size={20} />} title="الوضع الرمضاني" desc="ثيم ليلي ومهام مخصصة" checked={appSettings.ramadanMode} onChange={() => setAppSettings({...appSettings, ramadanMode: !appSettings.ramadanMode})} />
        <SettingRow icon={<Bell size={20} />} title="تذكيرات الصلاة" desc="تنبيهات ذكية" checked={appSettings.notifications} onChange={() => setAppSettings({...appSettings, notifications: !appSettings.notifications})} />
        <SettingRow icon={<Volume2 size={20} />} title="المؤثرات الصوتية" desc="صوت عند الإنجاز" checked={appSettings.soundEffects} onChange={() => setAppSettings({...appSettings, soundEffects: !appSettings.soundEffects})} />
        <SettingRow icon={<MapPin size={20} />} title="الموقع والقبلة" desc="للمواقيت والبوصلة" checked={appSettings.locationEnabled} onChange={() => { if(!appSettings.locationEnabled) fetchLocationAndPrayers(); else setAppSettings({...appSettings, locationEnabled: false}); }} />
        
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center gap-3"><Type size={20} className="text-slate-400" /><div><span className={`block font-bold text-sm ${theme.text}`}>حجم خط المصحف</span></div></div>
          <select value={appSettings.quranFontSize} onChange={(e) => setAppSettings({...appSettings, quranFontSize: e.target.value})} className="bg-slate-100 dark:bg-slate-800 text-sm font-bold rounded-xl px-3 py-2 outline-none">
            <option value="small">صغير</option><option value="medium">متوسط</option><option value="large">كبير جداً</option>
          </select>
        </div>
      </div>

      {/* زر البوصلة في الإعدادات أيضاً */}
      <button onClick={startCompass} className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg flex items-center justify-center gap-3 bg-gradient-to-r from-slate-800 to-slate-900`}>
        <Compass size={24} className="text-amber-400"/> فتح بوصلة القبلة
      </button>

      <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full py-4 text-red-500 font-bold text-sm bg-red-50 dark:bg-red-900/20 rounded-2xl">
        مسح الحساب والبيانات
      </button>
    </div>
  );

  return (
    <div className={`min-h-screen ${theme.bg} font-sans transition-colors duration-500 dir-rtl selection:bg-emerald-200`}>
      <div className="max-w-md mx-auto min-h-screen relative shadow-2xl overflow-hidden bg-inherit">
        
        <div className={`h-1.5 w-full bg-gradient-to-r ${isRamadan ? 'from-indigo-500 via-purple-500 to-amber-400' : 'from-emerald-400 via-teal-500 to-emerald-600'}`}></div>

        <header className={`pt-6 pb-4 px-6 flex justify-between items-center sticky top-0 z-20 ${theme.bg} backdrop-blur-xl bg-opacity-80`}>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${theme.gradient} flex items-center justify-center shadow-lg rotate-3`}>
               {isRamadan ? <Moon className="text-white" size={24}/> : <Leaf className="text-white" size={24} />}
            </div>
            <div>
              <h1 className={`text-2xl font-black tracking-tight ${theme.text}`}>سابقوا</h1>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl ${isRamadan ? 'bg-indigo-900/40' : 'bg-emerald-50'}`}>
            <Flame className="text-amber-500" size={18} />
            <span className={`text-sm font-black ${theme.text}`}>{userData.streak}</span>
          </div>
        </header>

        <main className="px-5 pt-2 h-[calc(100vh-80px)] overflow-y-auto scroll-smooth">
          {activeTab === 'home' && renderHome()}
          {activeTab === 'challenges' && renderChallenges()}
          {activeTab === 'quran' && <QuranApp theme={theme} settings={appSettings} onPageRead={() => setUserData(p => ({...p, quranPagesRead: p.quranPagesRead+1}))}/>}
          {activeTab === 'stats' && renderStats()}
          {activeTab === 'settings' && renderSettings()}
        </main>

        {/* Navigation */}
        <nav className={`absolute bottom-0 w-full ${theme.card} border-t px-6 py-4 pb-safe flex justify-between items-center z-30`}>
          {[
            { id: 'home', icon: Home, label: 'الرئيسية' },
            { id: 'challenges', icon: Target, label: 'تحديات' },
            { id: 'quran', icon: BookOpen, label: 'المصحف' },
            { id: 'stats', icon: BarChart2, label: 'إحصائيات' },
            { id: 'settings', icon: Settings, label: 'إعدادات' },
          ].map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1.5 p-2 transition-all duration-300 w-[70px] ${activeTab === item.id ? '-translate-y-2' : ''}`}>
              <div className={`relative ${activeTab === item.id ? theme.primaryText : theme.textMuted}`}>
                <item.icon size={26} strokeWidth={activeTab === item.id ? 2.5 : 2} />
                {activeTab === item.id && <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${theme.primary}`}></span>}
              </div>
              <span className={`text-[11px] font-bold ${activeTab === item.id ? theme.primaryText : 'opacity-0 h-0 overflow-hidden'}`}>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* بوصلة القبلة (Modal) */}
        {showCompass && (
          <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6 animate-fade-in text-white">
            <button onClick={() => setShowCompass(false)} className="absolute top-8 right-6 font-bold text-slate-300 bg-slate-800 px-5 py-2 rounded-full shadow-lg">رجوع</button>
            <h2 className="text-3xl font-black mb-2">بوصلة القبلة</h2>
            <p className="text-sm text-slate-400 mb-16 text-center px-8">ضع هاتفك بشكل مسطح للحصول على الاتجاه الصحيح.</p>
            
            <div className="relative w-80 h-80 rounded-full border-8 border-slate-800 flex items-center justify-center bg-slate-900 shadow-[0_0_80px_rgba(0,0,0,0.6)]">
               <div className="absolute w-full h-full transition-transform duration-200 ease-out" style={{ transform: `rotate(${-deviceHeading}deg)` }}>
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 text-red-500 font-black text-xl">N</div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-slate-500 font-bold">S</div>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">E</div>
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">W</div>
               </div>
               
               <div className="absolute w-full h-full transition-transform duration-200 ease-out" style={{ transform: `rotate(${qiblaBearing - deviceHeading}deg)` }}>
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.6)] mb-2 z-10">
                      <Compass className="text-slate-900" size={30}/>
                    </div>
                    <div className="w-1.5 h-24 bg-gradient-to-b from-amber-500 to-transparent"></div>
                  </div>
               </div>
               <div className="w-6 h-6 bg-slate-800 border-4 border-slate-700 rounded-full z-20"></div>
            </div>
            
            <div className="mt-16 text-center bg-slate-800/50 backdrop-blur-md px-10 py-6 rounded-3xl border border-slate-700">
              <div className="text-4xl font-black text-amber-400 mb-2">{Math.round(deviceHeading)}°</div>
              {Math.abs(deviceHeading - qiblaBearing) < 15 && (
                <div className="mt-4 text-emerald-400 font-black bg-emerald-900/40 px-6 py-2 rounded-full animate-pulse border border-emerald-500/30">أنت متجه نحو القبلة</div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* CSS */}
      <style dangerouslySetInnerHTML={{__html: `
        .dir-rtl { direction: rtl; }
        .animate-fade-in { animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .pb-safe { padding-bottom: env(safe-area-inset-bottom, 1.5rem); }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}

// ==========================================
// 3. مكون القرآن الكريم الكامل (متصل بـ API)
// ==========================================
function QuranApp({ theme, settings, onPageRead }) {
  const [page, setPage] = useState(1);
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedPage, setSavedPage] = useState(localStorage.getItem('sabiqu_quran_bookmark') || null);

  useEffect(() => {
    fetchPage(page);
  }, [page]);

  const fetchPage = async (pageNum) => {
    setLoading(true);
    try {
      // جلب الصفحة من API موثوق للمصحف العثماني
      const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`);
      const data = await res.json();
      setPageData(data.data);
      if(pageNum !== 1) onPageRead(); // زيادة عداد القراءة
    } catch (e) {
      console.error("Error fetching Quran page", e);
    }
    setLoading(false);
  };

  const handleSearch = () => {
    if (!searchQuery) return;
    // 1. بحث برقم الصفحة
    const num = parseInt(searchQuery);
    if (!isNaN(num) && num >= 1 && num <= 604) {
      setPage(num); setSearchQuery(''); return;
    }
    // 2. بحث باسم السورة (تقريبي)
    const surah = SURAHS.find(s => s.name.includes(searchQuery.replace('سورة ', '')));
    if (surah) { setPage(surah.page); setSearchQuery(''); }
    else alert('لم يتم العثور على السورة أو الصفحة. اكتب اسم سورة (مثل: الكهف) أو رقم صفحة (1-604)');
  };

  const toggleBookmark = () => {
    if (savedPage == page) { localStorage.removeItem('sabiqu_quran_bookmark'); setSavedPage(null); }
    else { localStorage.setItem('sabiqu_quran_bookmark', page); setSavedPage(page); }
  };

  const fontSizeClass = settings.quranFontSize === 'large' ? 'text-3xl leading-[2.5]' : settings.quranFontSize === 'small' ? 'text-xl leading-loose' : 'text-2xl leading-[2.2]';

  return (
    <div className="animate-fade-in pb-24 h-full flex flex-col">
      {/* شريط البحث والتحكم */}
      <div className={`p-4 rounded-3xl ${theme.card} border shadow-sm mb-4 space-y-4`}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-3.5 text-slate-400" size={20}/>
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="ابحث عن سورة أو رقم صفحة..."
              className={`w-full py-3 pr-10 pl-4 rounded-2xl outline-none font-bold text-sm ${isRamadan ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-800'}`}
            />
          </div>
          <button onClick={handleSearch} className={`px-4 rounded-2xl font-bold text-white ${theme.primary}`}>بحث</button>
        </div>
        
        <div className="flex justify-between items-center">
          <button onClick={toggleBookmark} className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all ${savedPage == page ? 'bg-amber-500 text-white' : `${theme.glass} ${theme.text}`}`}>
            <Bookmark size={18} fill={savedPage == page ? "currentColor" : "none"}/> {savedPage == page ? 'محفوظة' : 'حفظ الصفحة'}
          </button>
          {savedPage && savedPage != page && (
             <button onClick={() => setPage(parseInt(savedPage))} className={`text-xs font-bold underline ${theme.primaryText}`}>الذهاب للعلامة</button>
          )}
        </div>
      </div>

      {/* منطقة المصحف (الورقة) */}
      <div className={`flex-1 relative rounded-3xl overflow-hidden shadow-inner border-[6px] border-double ${isRamadan ? 'bg-[#1a1c29] border-indigo-900/50 text-indigo-100' : 'bg-[#fdfbf7] border-amber-200 text-[#2c3e50]'}`}>
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Loader2 className={`animate-spin mb-4 ${theme.primaryText}`} size={40} />
            <span className="font-bold">جاري تحميل الصفحة...</span>
          </div>
        ) : pageData ? (
          <div className="h-full overflow-y-auto p-6 pb-20 text-center font-serif">
            {/* ترويسة السورة (تظهر إذا كانت بداية سورة) */}
            {pageData.ayahs[0].numberInSurah === 1 && (
               <div className={`py-4 mb-6 border-y-2 border-dashed ${isRamadan ? 'border-indigo-800' : 'border-amber-300'}`}>
                 <h2 className="text-3xl font-black">{pageData.ayahs[0].surah.name}</h2>
                 {pageData.ayahs[0].surah.number !== 1 && pageData.ayahs[0].surah.number !== 9 && (
                    <div className="text-xl mt-4 font-bold">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</div>
                 )}
               </div>
            )}
            
            {/* الآيات */}
            <div className={fontSizeClass} style={{fontFamily: "'Amiri', 'Traditional Arabic', serif", wordSpacing: '2px'}}>
              {pageData.ayahs.map((ayah, i) => (
                <span key={i}>
                  {/* إزالة البسملة من أول الآية إذا لم تكن الفاتحة لأننا عرضناها فوق */}
                  {ayah.numberInSurah === 1 && ayah.surah.number !== 1 && ayah.text.startsWith("بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ") ? ayah.text.replace("بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ", "") : ayah.text}
                  <span className={`inline-block mx-2 font-sans text-sm font-bold w-8 h-8 rounded-full border border-current flex items-center justify-center align-middle opacity-80 ${isRamadan ? 'text-amber-400' : 'text-amber-600'}`}>
                    {ayah.numberInSurah}
                  </span>
                </span>
              ))}
            </div>
            
            <div className={`mt-10 text-sm font-bold opacity-50 flex justify-between`}>
               <span>الجزء {pageData.ayahs[0].juz}</span>
               <span>{pageData.ayahs[0].surah.name}</span>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-red-500 font-bold">حدث خطأ في التحميل. تحقق من الإنترنت.</div>
        )}

        {/* أزرار التقليب السفلية */}
        <div className={`absolute bottom-0 w-full p-4 flex justify-between items-center backdrop-blur-md ${isRamadan ? 'bg-slate-900/80' : 'bg-white/80'}`}>
          <button onClick={() => setPage(p => Math.min(604, p + 1))} disabled={page === 604} className={`px-6 py-3 rounded-xl font-black flex items-center gap-2 transition-transform active:scale-95 ${theme.primary} text-white disabled:opacity-50`}>
            الصفحة التالية <ChevronLeft size={20}/>
          </button>
          <span className="font-black text-lg">{page}</span>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className={`px-6 py-3 rounded-xl font-black flex items-center gap-2 transition-transform active:scale-95 ${theme.primary} text-white disabled:opacity-50`}>
            <ChevronRight size={20}/> السابقة
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingRow({ icon, title, desc, checked, onChange }) {
  return (
    <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
      <div className="flex items-center gap-3">
        <div className="text-slate-400">{icon}</div>
        <div><span className="block font-bold text-sm">{title}</span><span className="text-[10px] text-slate-500">{desc}</span></div>
      </div>
      <button onClick={onChange} className={`w-12 h-6 rounded-full relative transition-colors duration-300 ${checked ? 'bg-emerald-500 dark:bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
        <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform duration-300 ${checked ? 'left-0.5 translate-x-6' : 'left-0.5'}`}></div>
      </button>
    </div>
  );
}

function OnboardingScreen({ onComplete, theme }) {
  const [data, setData] = useState({ name: '', age: '', level: '' });
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 dir-rtl font-sans relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-emerald-600 rounded-full blur-[150px] opacity-30"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-teal-600 rounded-full blur-[150px] opacity-20"></div>

      <div className="w-full max-w-md relative z-10 space-y-8 animate-fade-in">
        <div className="text-center">
          <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-[2rem] mx-auto mb-6 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.4)] rotate-3">
            <Leaf size={48} className="text-white"/>
          </div>
          <h1 className="text-4xl font-black mb-2 tracking-tight">سابقوا</h1>
          <p className="text-emerald-400 font-bold">رحلة استثنائية نحو الطاعة</p>
        </div>

        <div className="bg-slate-900/60 backdrop-blur-2xl p-8 rounded-[2.5rem] border border-slate-700/50 shadow-2xl space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-300 mb-3">ما اسمك الجميل؟</label>
            <div className="relative">
              <User className="absolute right-4 top-4 text-emerald-500" size={20}/>
              <input type="text" value={data.name} onChange={e => setData({...data, name: e.target.value})} placeholder="اكتب اسمك هنا..." className="w-full bg-slate-950/50 border border-slate-700 rounded-2xl py-4 pr-12 pl-4 text-white font-bold focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 mb-3">مستوى همتك الحالي</label>
            <div className="grid grid-cols-1 gap-3">
              {['مبتدئ (أساسيات وفرائض)', 'متوسط (سنن وأوراد ثابتة)', 'متقدم (قيام ونوافل مكثفة)'].map(lvl => {
                const shortLvl = lvl.split(' ')[0];
                return (
                  <button key={shortLvl} onClick={() => setData({...data, level: shortLvl})} className={`py-4 px-4 rounded-2xl text-sm font-bold transition-all border-2 flex justify-between items-center ${data.level === shortLvl ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-600'}`}>
                    <span>{lvl}</span>
                    {data.level === shortLvl && <CheckCircle2 size={18}/>}
                  </button>
                )
              })}
            </div>
          </div>

          <button onClick={() => onComplete(data)} disabled={!data.name || !data.level} className="w-full mt-6 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black py-4 rounded-2xl hover:scale-105 active:scale-95 transition-transform shadow-[0_10px_30px_rgba(16,185,129,0.3)] disabled:opacity-50 disabled:scale-100 disabled:shadow-none">
            توكلت على الله
          </button>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `.dir-rtl { direction: rtl; } .animate-fade-in { animation: fadeIn 0.8s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }`}} />
    </div>
  );
}


```
