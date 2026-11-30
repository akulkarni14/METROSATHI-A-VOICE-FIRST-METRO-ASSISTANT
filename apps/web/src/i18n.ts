import type { Language } from './types';
const en={
 tagline:'A little guidance. A better journey.',city:'NAGPUR METRO COMPANION',journey:'Plan a journey',timetables:'Timetables & sources',
 eyebrow:'YOUR CITY. YOUR LANGUAGE.',title:'Where are we\ngoing today?',subtitle:'Tell MetroSathi your destination. We’ll help you find your way, one station at a time.',
 assistant:'Your travel companion',ready:'Ready when you are',listening:'Listening… tap to finish',processing:'Finding your way…',speaking:'Speaking…',error:'Let’s try again',
 tap:'Tap to speak',stop:'Stop listening',replay:'Listen again',mute:'Mute voice',unmute:'Enable voice',
 try:'TRY SAYING',example:'“Sitabuldi se Airport South jaana hai”',example2:'“Prajapati Nagar to Khapri”',
 type:'Or type your journey',send:'Send',from:'Starting station',to:'Destination',choose:'Choose a station',review:'Review journey',
 confirm:'Yes, show my route',cancel:'Cancel',route:'Your journey',stops:'stops',transfer:'interchange',direct:'Direct journey',towards:'Towards',
 unavailable:'Unavailable',fare:'Verified fare',platform:'Platform',times:'Current train times',
 fareNote:'We’ll show fares and train times when verified information is available.',book:'Create demo booking',bookConfirm:'Confirm demo booking',
 demo:'DEMO ONLY',demoNote:'Not valid for travel. No payment taken.',cancelled:'Demo booking cancelled',
 map:'The city, connected',mapSub:'Two lines. One interchange at Sitabuldi.',orange:'Orange Line',aqua:'Aqua Line',schematic:'Schematic map · not to scale',
 data:'Published network',checked:'Source checked',status:'Voice & data',language:'Your language',browser:'Browser voice',cloud:'Cloud transcription',
 cloudNote:'Cloud mode sends your recording to OpenAI for transcription. MetroSathi does not save the audio.',voiceNote:'Spoken responses use a computer-generated voice.',recognitionEngine:'Voice input',recognitionModel:'Recognition quality',speakingVoice:'Speaking voice',smallModel:'Whisper Small · fastest',mediumModel:'Whisper Medium · more accurate',largeModel:'Whisper Large · optional',piper:'Piper neural voice',modelUnavailable:'Not installed in this Docker image',voiceSettings:'Voice settings',noKeyBadge:'LOCAL · NO KEY',browserInput:'Browser recognition',inputHelp:'Choose where speech is recognized',qualityHelp:'Balance speed and accuracy',outputHelp:'Choose how replies are spoken',
 history:'This visit',empty:'Your next journey starts here.',reset:'Start a new session',
 micDenied:'Microphone access was denied. Allow it in browser settings or type your journey.',
 unsupported:'Speech recognition is unavailable in this browser. Select cloud transcription if configured, or type your journey.',
 noSpeech:'No clear speech was detected. Please try again.',networkError:'Could not connect. Check the API is running, then try again.',
 sessionExpired:'Your session expired. Start a new session to continue.',voiceMissing:'No installed voice matches this language. The response is shown as text.',
 historic:'Historical reference · not a live timetable',scheduleTitle:'Know your lines.',scheduleSub:'The supplied timetables are useful references, but are not verified for travel today.',
 scheduleWarning:'Current departures, journey times and numbered platforms are unavailable. Please check with Nagpur Metro before travelling.',
 orangeDirection:'Automotive Square ↔ Khapri',aquaDirection:'Prajapati Nagar ↔ Lokmanya Nagar',effective:'Printed effective date',
 orangeDate:'24 June 2024',aquaDate:'24 June 2024 / 26 January 2024 (conflicting headers)',pdf:'Open source PDF',official:'Official timetable',
 detail:'Each timetable column describes a trip. Depot, standby and partial-service entries are not ordinary end-to-end passenger services. UP/DN labels indicate operating direction, not numbered platforms.',
 naming:'The Aqua PDF uses “Ambazari Lake/View” where the workbook lists Dharampeth College. Historical schedule joins require a reviewed name mapping.',
 source:'Official route map',selectLanguage:'Choose your language',welcome:'Your journey starts with a hello.',start:'Let’s go',
 correction:'You can change either station and review again.',loading:'Getting MetroSathi ready…',heard:'YOU SAID',
 routeWaiting:'Your route will appear here',routeWaitingSub:'Speak your journey, or select two stations. We’ll confirm them before planning.',
 step1:'Tell us',step2:'Confirm',step3:'Explore',
};
type Copy=typeof en;
const hi:Copy={...en,
tagline:'थोड़ा मार्गदर्शन। बेहतर यात्रा।',city:'नागपुर मेट्रो साथी',journey:'यात्रा की योजना',timetables:'समय-सारणी और स्रोत',eyebrow:'आपका शहर। आपकी भाषा।',title:'आज कहाँ\nजाना है?',subtitle:'अपना गंतव्य बताइए। मेट्रोसाथी हर स्टेशन पर आपका मार्गदर्शन करेगा।',assistant:'आपका यात्रा साथी',ready:'आप बोल सकते हैं',listening:'सुन रहा हूँ… रोकने के लिए दबाएँ',processing:'मार्ग खोज रहे हैं…',speaking:'बोल रहा हूँ…',error:'फिर कोशिश करें',tap:'बोलने के लिए दबाएँ',stop:'सुनना रोकें',replay:'फिर सुनें',mute:'आवाज़ बंद करें',unmute:'आवाज़ चालू करें',try:'ऐसे बोलें',example:'“सीताबर्डी से एयरपोर्ट साउथ जाना है”',example2:'“प्रजापति नगर से खापरी”',type:'या अपनी यात्रा लिखें',send:'भेजें',from:'शुरुआती स्टेशन',to:'गंतव्य',choose:'स्टेशन चुनें',review:'यात्रा देखें',confirm:'हाँ, मार्ग दिखाएँ',cancel:'रद्द करें',route:'आपकी यात्रा',stops:'स्टॉप',transfer:'इंटरचेंज',direct:'सीधा मार्ग',towards:'की ओर',unavailable:'उपलब्ध नहीं',fare:'सत्यापित किराया',platform:'प्लेटफ़ॉर्म',times:'वर्तमान ट्रेन समय',fareNote:'सत्यापित जानकारी मिलने पर किराया और समय दिखाएँगे।',book:'डेमो बुकिंग बनाएँ',bookConfirm:'डेमो बुकिंग की पुष्टि करें',demo:'केवल डेमो',demoNote:'यात्रा के लिए मान्य नहीं। कोई भुगतान नहीं।',cancelled:'डेमो बुकिंग रद्द',map:'शहर से जुड़ें',mapSub:'दो लाइनें। सीताबर्डी पर एक इंटरचेंज।',orange:'ऑरेंज लाइन',aqua:'एक्वा लाइन',schematic:'सांकेतिक मानचित्र · पैमाने पर नहीं',data:'प्रकाशित नेटवर्क',checked:'स्रोत जाँच',status:'आवाज़ और डेटा',language:'आपकी भाषा',browser:'ब्राउज़र आवाज़',cloud:'क्लाउड ट्रांसक्रिप्शन',cloudNote:'क्लाउड मोड आपकी रिकॉर्डिंग OpenAI को भेजता है। मेट्रोसाथी ऑडियो नहीं सहेजता।',voiceNote:'बोली गई आवाज़ कंप्यूटर द्वारा बनाई जाती है।',history:'इस सत्र में',empty:'अगली यात्रा यहीं से शुरू होती है।',reset:'नया सत्र शुरू करें',micDenied:'माइक्रोफ़ोन की अनुमति नहीं है। सेटिंग में अनुमति दें या यात्रा लिखें।',unsupported:'इस ब्राउज़र में वाक् पहचान उपलब्ध नहीं। क्लाउड उपलब्ध हो तो चुनें या यात्रा लिखें।',noSpeech:'स्पष्ट आवाज़ नहीं मिली। फिर कोशिश करें।',networkError:'सर्वर से संपर्क नहीं हुआ। फिर कोशिश करें।',sessionExpired:'सत्र समाप्त हो गया। नया सत्र शुरू करें।',voiceMissing:'इस भाषा की आवाज़ उपलब्ध नहीं। उत्तर पढ़ सकते हैं।',historic:'ऐतिहासिक संदर्भ · वर्तमान समय-सारणी नहीं',scheduleTitle:'अपनी लाइन जानें।',scheduleSub:'दी गई समय-सारणियाँ उपयोगी संदर्भ हैं, लेकिन आज की यात्रा के लिए सत्यापित नहीं हैं।',scheduleWarning:'वर्तमान समय, यात्रा अवधि और प्लेटफ़ॉर्म नंबर उपलब्ध नहीं हैं। यात्रा से पहले नागपुर मेट्रो से जाँचें।',orangeDirection:'ऑटोमोटिव चौक ↔ खापरी',aquaDirection:'प्रजापति नगर ↔ लोकमान्य नगर',effective:'छपी प्रभावी तिथि',orangeDate:'24 जून 2024',aquaDate:'24 जून 2024 / 26 जनवरी 2024 (विरोधी शीर्षक)',pdf:'मूल PDF खोलें',official:'आधिकारिक समय-सारणी',detail:'हर कॉलम एक ट्रिप है। डिपो, स्टैंडबाय और आंशिक सेवाएँ सामान्य पूरी यात्री यात्रा नहीं हैं। UP/DN दिशा हैं, प्लेटफ़ॉर्म नंबर नहीं।',naming:'एक्वा PDF में धरमपेठ कॉलेज की जगह Ambazari Lake/View नाम है। जोड़ने से पहले नाम की जाँच आवश्यक है।',source:'आधिकारिक मार्ग मानचित्र',selectLanguage:'अपनी भाषा चुनें',welcome:'नमस्ते से शुरू करें अपनी यात्रा।',start:'चलें',correction:'स्टेशन बदलकर फिर समीक्षा कर सकते हैं।',loading:'मेट्रोसाथी तैयार हो रहा है…',heard:'आपने कहा',routeWaiting:'आपका मार्ग यहाँ दिखेगा',routeWaitingSub:'यात्रा बोलें या दो स्टेशन चुनें। पहले आपकी पुष्टि लेंगे।',step1:'बताइए',step2:'पुष्टि',step3:'मार्ग देखें'};
const mr:Copy={...hi,
tagline:'थोडे मार्गदर्शन. सुंदर प्रवास.',city:'नागपूर मेट्रो साथी',journey:'प्रवास ठरवा',timetables:'वेळापत्रके आणि स्रोत',eyebrow:'तुमचे शहर. तुमची भाषा.',title:'आज कुठे\nजायचे आहे?',subtitle:'तुमचे गंतव्य सांगा. मेट्रोसाथी प्रत्येक स्टेशनवर तुमची साथ देईल.',assistant:'तुमचा प्रवास साथी',ready:'तुम्ही बोलू शकता',listening:'ऐकत आहे… थांबवण्यासाठी दाबा',processing:'मार्ग शोधत आहे…',speaking:'बोलत आहे…',error:'पुन्हा प्रयत्न करा',tap:'बोलण्यासाठी दाबा',stop:'ऐकणे थांबवा',replay:'पुन्हा ऐका',mute:'आवाज बंद करा',unmute:'आवाज सुरू करा',try:'असे बोला',example:'“सीताबर्डी वरून विमानतळ साऊथला जायचे आहे”',example2:'“प्रजापती नगर ते खापरी”',type:'किंवा तुमचा प्रवास लिहा',send:'पाठवा',from:'सुरुवातीचे स्टेशन',to:'गंतव्य',choose:'स्टेशन निवडा',review:'प्रवास तपासा',confirm:'हो, मार्ग दाखवा',cancel:'रद्द करा',route:'तुमचा प्रवास',stops:'थांबे',transfer:'इंटरचेंज',direct:'थेट प्रवास',towards:'च्या दिशेने',unavailable:'उपलब्ध नाही',fare:'पडताळलेले भाडे',platform:'प्लॅटफॉर्म',times:'सध्याच्या ट्रेनच्या वेळा',fareNote:'पडताळलेली माहिती मिळाल्यावर भाडे आणि वेळा दाखवू.',book:'डेमो बुकिंग करा',bookConfirm:'डेमो बुकिंगची पुष्टी करा',demo:'फक्त डेमो',demoNote:'प्रवासासाठी वैध नाही. पैसे घेतलेले नाहीत.',cancelled:'डेमो बुकिंग रद्द',map:'जोडलेले शहर',mapSub:'दोन लाइन. सीताबर्डी येथे एक इंटरचेंज.',orange:'ऑरेंज लाइन',aqua:'अॅक्वा लाइन',schematic:'सांकेतिक नकाशा · प्रमाणानुसार नाही',data:'प्रकाशित नेटवर्क',checked:'स्रोत तपासला',status:'आवाज आणि डेटा',language:'तुमची भाषा',browser:'ब्राउझर आवाज',cloud:'क्लाउड ट्रान्सक्रिप्शन',cloudNote:'क्लाउड मोड तुमचे रेकॉर्डिंग OpenAI कडे पाठवतो. मेट्रोसाथी ऑडिओ साठवत नाही.',voiceNote:'बोलणारा आवाज संगणकाने तयार केलेला आहे.',history:'या सत्रात',empty:'पुढचा प्रवास इथून सुरू होतो.',reset:'नवीन सत्र सुरू करा',micDenied:'मायक्रोफोनची परवानगी नाही. सेटिंगमध्ये परवानगी द्या किंवा प्रवास लिहा.',unsupported:'या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. क्लाउड उपलब्ध असल्यास निवडा किंवा प्रवास लिहा.',noSpeech:'स्पष्ट आवाज मिळाला नाही. पुन्हा प्रयत्न करा.',networkError:'सर्व्हरशी संपर्क झाला नाही. पुन्हा प्रयत्न करा.',sessionExpired:'सत्र संपले. नवीन सत्र सुरू करा.',voiceMissing:'या भाषेचा आवाज उपलब्ध नाही. उत्तर वाचू शकता.',historic:'ऐतिहासिक संदर्भ · सध्याचे वेळापत्रक नाही',scheduleTitle:'तुमची लाइन जाणून घ्या.',scheduleSub:'दिलेली वेळापत्रके संदर्भासाठी आहेत. आजच्या प्रवासासाठी त्यांची पडताळणी झालेली नाही.',scheduleWarning:'सध्याच्या वेळा, प्रवासाचा कालावधी आणि प्लॅटफॉर्म क्रमांक उपलब्ध नाहीत. प्रवासापूर्वी नागपूर मेट्रोकडे तपासा.',orangeDirection:'ऑटोमोटिव चौक ↔ खापरी',aquaDirection:'प्रजापती नगर ↔ लोकमान्य नगर',effective:'छापील लागू तारीख',orangeDate:'24 जून 2024',aquaDate:'24 जून 2024 / 26 जानेवारी 2024 (विरोधी शीर्षके)',pdf:'मूळ PDF उघडा',official:'अधिकृत वेळापत्रक',detail:'प्रत्येक स्तंभ एक ट्रिप आहे. डेपो, स्टँडबाय आणि अंशतः सेवा सामान्य संपूर्ण प्रवासी सेवा नाहीत. UP/DN म्हणजे दिशा, प्लॅटफॉर्म क्रमांक नाही.',naming:'अॅक्वा PDF मध्ये धरमपेठ कॉलेजच्या जागी Ambazari Lake/View नाव आहे. जोडण्यापूर्वी नाव तपासणे आवश्यक आहे.',source:'अधिकृत मार्ग नकाशा',selectLanguage:'तुमची भाषा निवडा',welcome:'नमस्काराने सुरू होतो तुमचा प्रवास.',start:'चला',correction:'स्टेशन बदलून पुन्हा तपासू शकता.',loading:'मेट्रोसाथी तयार होत आहे…',heard:'तुम्ही म्हणालात',routeWaiting:'तुमचा मार्ग इथे दिसेल',routeWaitingSub:'प्रवास सांगा किंवा दोन स्टेशन निवडा. आधी तुमची पुष्टी घेऊ.',step1:'सांगा',step2:'पुष्टी',step3:'मार्ग पहा'};
en.cloud='Server speech · no key needed';
en.cloudNote='Click the microphone to record, then click again to send. Audio is transcribed on this app’s server and is not saved.';
hi.cloud='सर्वर आवाज़ · कुंजी आवश्यक नहीं';
hi.cloudNote='रिकॉर्ड करने के लिए माइक दबाएँ, भेजने के लिए फिर दबाएँ। ऑडियो ऐप के सर्वर पर संसाधित होता है और सहेजा नहीं जाता।';
mr.cloud='सर्व्हर आवाज · की आवश्यक नाही';
mr.cloudNote='रेकॉर्ड करण्यासाठी माइक दाबा, पाठवण्यासाठी पुन्हा दाबा. ऑडिओ ॲपच्या सर्व्हरवर प्रक्रिया होतो आणि साठवला जात नाही.';
en.fareNote='Actual token fare from the supplied Nagpur Metro fare matrix.';
en.book='Save journey plan';
en.bookConfirm='Save this journey plan? No payment or ticket is issued.';
en.demo='JOURNEY SAVED';
en.demoNote='Plan saved locally for this session. No payment or travel ticket was issued.';
en.cancelled='Journey plan cancelled';
en.cloud='Self-hosted speech · no key needed';
hi.fareNote='दिए गए नागपुर मेट्रो किराया मैट्रिक्स से वास्तविक टोकन किराया।';
hi.book='यात्रा योजना सहेजें';
hi.bookConfirm='यह यात्रा योजना सहेजें? भुगतान या टिकट जारी नहीं होगा।';
hi.demo='यात्रा सहेजी गई';
hi.demoNote='योजना इस सत्र के लिए सहेजी गई। भुगतान या यात्रा टिकट जारी नहीं हुआ।';
hi.cancelled='यात्रा योजना रद्द';
hi.cloud='स्वयं-होस्टेड आवाज़ · कुंजी आवश्यक नहीं';
mr.fareNote='दिलेल्या नागपूर मेट्रो भाडे मॅट्रिक्समधील वास्तविक टोकन भाडे.';
mr.book='प्रवास योजना जतन करा';
mr.bookConfirm='ही प्रवास योजना जतन करायची? पैसे किंवा तिकीट दिले जाणार नाही.';
mr.demo='प्रवास जतन केला';
mr.demoNote='योजना या सत्रासाठी जतन केली. पैसे किंवा प्रवासाचे तिकीट दिलेले नाही.';
mr.cancelled='प्रवास योजना रद्द';
mr.cloud='स्वतःच्या सर्व्हरवरील आवाज · की आवश्यक नाही';
Object.assign(en,{
 historic:'Published timetable · 2024 edition',
 scheduleSub:'Explore the supplied Orange and Aqua Line schedules. Confirm a journey to see station-specific train times.',
 scheduleWarning:'Times follow the supplied published schedules in IST. They do not include live delays or service changes.',
 detail:'Each column represents a trip. Journey cards show scheduled departures and arrivals for the selected section; blank stops and non-passenger movements are not treated as through services.',
 naming:'The Aqua timetable name Ambazari Lake/View is matched to Dharampeth College in the station network.',
 cloudNote:'Tap to record. Pause to submit automatically, or tap again to finish. Audio is processed on this app’s server and is not saved.',
});
Object.assign(hi,{
 historic:'प्रकाशित समय-सारणी · 2024 संस्करण',
 scheduleSub:'ऑरेंज और एक्वा लाइन की दी गई समय-सारणियाँ देखें। स्टेशन के अनुसार समय देखने के लिए यात्रा की पुष्टि करें।',
 scheduleWarning:'समय दी गई प्रकाशित समय-सारणी के अनुसार IST में हैं। लाइव देरी या सेवा में बदलाव शामिल नहीं हैं।',
 detail:'हर कॉलम एक यात्रा है। यात्रा कार्ड चुने गए खंड का प्रस्थान और आगमन दिखाते हैं। खाली स्टॉप और गैर-यात्री गतिविधियाँ पूरी यात्रा नहीं मानी जातीं।',
 naming:'एक्वा समय-सारणी का Ambazari Lake/View स्टेशन नेटवर्क के धरमपेठ कॉलेज से जोड़ा गया है।',
 recognitionEngine:'आवाज़ इनपुट',recognitionModel:'पहचान गुणवत्ता',speakingVoice:'बोलने की आवाज़',smallModel:'स्मॉल · सबसे तेज़',mediumModel:'मीडियम · अधिक सटीक',largeModel:'लार्ज · वैकल्पिक',piper:'पाइपर न्यूरल आवाज़',modelUnavailable:'इस Docker इमेज में इंस्टॉल नहीं है',
});
Object.assign(mr,{
 historic:'प्रकाशित वेळापत्रक · 2024 आवृत्ती',
 scheduleSub:'दिलेली ऑरेंज आणि अॅक्वा लाइनची वेळापत्रके पहा. स्टेशननुसार वेळा पाहण्यासाठी प्रवासाची पुष्टी करा.',
 scheduleWarning:'वेळा दिलेल्या प्रकाशित वेळापत्रकानुसार IST मध्ये आहेत. थेट विलंब किंवा सेवेतील बदल समाविष्ट नाहीत.',
 detail:'प्रत्येक स्तंभ एक फेरी आहे. प्रवास कार्ड निवडलेल्या भागाचे प्रस्थान आणि आगमन दाखवते. रिकामे थांबे आणि गैर-प्रवासी हालचाली पूर्ण फेरी मानल्या जात नाहीत.',
 naming:'अॅक्वा वेळापत्रकातील Ambazari Lake/View हे नेटवर्कमधील धरमपेठ कॉलेजशी जोडले आहे.',
 recognitionEngine:'आवाज इनपुट',recognitionModel:'ओळख गुणवत्ता',speakingVoice:'बोलण्याचा आवाज',smallModel:'स्मॉल · सर्वात वेगवान',mediumModel:'मीडियम · अधिक अचूक',largeModel:'लार्ज · ऐच्छिक',piper:'पायपर न्यूरल आवाज',modelUnavailable:'या Docker इमेजमध्ये इंस्टॉल केलेले नाही',
});
Object.assign(en,{
 book:'Book ticket',bookConfirm:'Confirm ticket booking',demo:'TICKET BOOKING CONFIRMED',cancelled:'Ticket booking cancelled',
 demoNote:'This is a demonstration ticket and is not valid for travel. No payment has been collected. Live ticket issuance, secure payment processing, and official student concessions are planned for future releases, subject to integration with and approval from the metro operator.',
});
Object.assign(hi,{
 book:'टिकट बुक करें',bookConfirm:'टिकट बुकिंग की पुष्टि करें',demo:'टिकट बुकिंग की पुष्टि हो गई',cancelled:'टिकट बुकिंग रद्द',
 demoNote:'यह प्रदर्शन हेतु बनाया गया टिकट है और यात्रा के लिए मान्य नहीं है। कोई भुगतान नहीं लिया गया है। वास्तविक टिकट जारी करना, सुरक्षित भुगतान और आधिकारिक छात्र रियायतें भविष्य के संस्करणों के लिए प्रस्तावित हैं; ये मेट्रो संचालक के साथ एकीकरण और उनकी स्वीकृति के अधीन होंगी।',
});
Object.assign(mr,{
 book:'तिकीट बुक करा',bookConfirm:'तिकीट बुकिंगची पुष्टी करा',demo:'तिकीट बुकिंगची पुष्टी झाली',cancelled:'तिकीट बुकिंग रद्द',
 demoNote:'हे प्रात्यक्षिकासाठी तयार केलेले तिकीट असून प्रवासासाठी वैध नाही. कोणतेही पैसे आकारलेले नाहीत. प्रत्यक्ष तिकीट वितरण, सुरक्षित देयक प्रक्रिया आणि अधिकृत विद्यार्थी सवलती पुढील आवृत्त्यांसाठी नियोजित आहेत; त्या मेट्रो संचालकाशी एकत्रीकरण आणि त्यांच्या मंजुरीच्या अधीन असतील.',
});
Object.assign(hi,{voiceSettings:'आवाज़ सेटिंग',noKeyBadge:'स्थानीय · कुंजी नहीं',browserInput:'ब्राउज़र पहचान',inputHelp:'आवाज़ कहाँ पहचानी जाए',qualityHelp:'गति और सटीकता चुनें',outputHelp:'जवाब की आवाज़ चुनें'});
Object.assign(mr,{voiceSettings:'आवाज सेटिंग',noKeyBadge:'स्थानिक · की नाही',browserInput:'ब्राउझर ओळख',inputHelp:'आवाज कुठे ओळखायचा ते निवडा',qualityHelp:'वेग आणि अचूकता निवडा',outputHelp:'उत्तराचा आवाज निवडा'});
Object.assign(hi,{smallModel:'Whisper Small · सबसे तेज़',mediumModel:'Whisper Medium · अधिक सटीक',largeModel:'Whisper Large · वैकल्पिक'});
Object.assign(mr,{smallModel:'Whisper Small · सर्वात वेगवान',mediumModel:'Whisper Medium · अधिक अचूक',largeModel:'Whisper Large · ऐच्छिक'});
export const copy:Record<Language,Copy>={en,hi,mr};
export const languageNames:Record<Language,string>={en:'English',hi:'हिन्दी',mr:'मराठी'};
