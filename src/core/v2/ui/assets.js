// Icons: Material Symbols by Google, Apache License 2.0.
const ICONS = {
  chat: '{{text:icons/chat.svg}}',
  selectors: '{{text:icons/selectors.svg}}',
  export: '{{text:icons/export.svg}}',
  settings: '{{text:icons/settings.svg}}',
  list: '{{text:icons/list.svg}}',
  sender: '{{text:icons/person.svg}}',
  date: '{{text:icons/date.svg}}',
  image: '{{text:icons/image.svg}}',
  audio: '{{text:icons/voice.svg}}',
  play: '{{text:icons/play.svg}}',
  stop: '{{text:icons/stop.svg}}',
  file: '{{text:icons/file.svg}}',
  folder: '{{text:icons/folder.svg}}'
};

// Letters only, renamed subsets under the SIL Open Font License 1.1 (openfontlicense.org):
// IDM Title from Raleway, Copyright 2010 The Raleway Project Authors (impallari@gmail.com)
// IDM Text from Source Sans 3, Copyright 2010-2020 Adobe (http://www.adobe.com/)
const FONTS = [
  ['IDM Title', 700, '{{base64:fonts/raleway-700.woff2}}'],
  ['IDM Text', 400, '{{base64:fonts/source-sans-3-400.woff2}}'],
  ['IDM Text', 600, '{{base64:fonts/source-sans-3-600.woff2}}'],
  ['IDM Text', 700, '{{base64:fonts/source-sans-3-700.woff2}}']
];

let loadedFonts = [];

// Handed over as bytes instead of a url: the page's security policy can refuse font urls.
function loadFonts() {
  loadedFonts = FONTS.map(([family, weight, data]) => {
    const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
    const font = new FontFace(family, bytes, { weight: String(weight) });
    document.fonts.add(font);
    font.load().catch(() => {});
    return font;
  });
}

function unloadFonts() {
  loadedFonts.forEach(font => document.fonts.delete(font));
  loadedFonts = [];
}
