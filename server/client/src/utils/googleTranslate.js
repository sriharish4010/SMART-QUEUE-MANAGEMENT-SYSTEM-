// Google Translate Integration
export const initGoogleTranslate = () => {
  // Check if the script is already loaded
  if (document.getElementById('google-translate-script')) {
    return;
  }

  // Add Google Translate script
  const script = document.createElement('script');
  script.id = 'google-translate-script';
  script.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  document.body.appendChild(script);

  // Initialize Google Translate Element
  window.googleTranslateElementInit = () => {
    if (window.google && window.google.translate) {
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,es,fr,de,it,pt,ru,zh-CN,ja,ko,ar,hi',
          layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
          autoDisplay: false,
        },
        'google_translate_element'
      );
    }
  };
};

export const addTranslateWidget = (containerId = 'google_translate_element') => {
  const container = document.getElementById(containerId);
  if (container && !container.hasChildNodes()) {
    // The widget will be automatically inserted by Google Translate
    return true;
  }
  return false;
};
