/**
 * Tiny two-language layer. English is the source language: the keys are the
 * exact English strings, so a missing Russian entry degrades to English instead
 * of showing a raw key. `{name}` placeholders are filled by `tr()`.
 */
export type Locale = "en" | "ru";

export const LOCALE_COOKIE = "biax_locale";
/** Cookie value that means "follow the browser", instead of a fixed language. */
export const LOCALE_AUTO = "auto";
export const DEFAULT_LOCALE: Locale = "en";

export function normalizeLocale(value: string | null | undefined): Locale {
  return value === "ru" ? "ru" : "en";
}

/**
 * Picks the best supported language from an `Accept-Language` header, so a
 * first visit opens in the visitor's own language. The cookie always wins
 * when it holds an explicit choice.
 */
export function localeFromAcceptLanguage(
  header: string | null | undefined,
): Locale {
  if (!header) return DEFAULT_LOCALE;

  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim(), q: Number.isFinite(quality) ? quality : 0 };
    })
    .filter((item) => item.tag && item.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const item of ranked) {
    const primary = item.tag.split("-")[0];
    if (primary === "ru") return "ru";
    if (primary === "en") return "en";
  }

  return DEFAULT_LOCALE;
}

const RU: Record<string, string> = {
  /* ── shared ─────────────────────────────────────────────────────────── */
  "log in": "войти",
  "log out": "выйти",
  "settings": "настройки",
  "close": "закрыть",
  "language": "язык",
  "auto": "авто",
  "auto follows your browser language.": "авто — подстраивается под язык браузера.",
  "theme": "тема",
  "night theme": "ночная тема",
  "black theme": "чёрная тема",
  "deep blue, softer contrast": "тёмно-синяя, мягче чёрной",
  "pitch black, the default": "полностью чёрная, по умолчанию",
  "back home": "на главную",
  "privacy": "приватность",
  "terms": "условия",
  "cookies": "cookie",
  "claim": "занять",
  "claim it": "занять",
  "claim yours": "занять имя",
  "claim a name": "занять имя",
  "claim your name": "займи своё имя",
  "your name": "твоё имя",
  "your address": "твой адрес",
  "email": "почта",
  "password": "пароль",
  "your password": "твой пароль",
  "checking…": "проверяем…",
  "checking": "проверяем",
  "playground": "песочница",
  "layouts": "макеты",
  "faq": "вопросы",
  "new": "новое",
  "views": "просмотров",
  "links": "ссылок",
  "1 view": "1 просмотр",
  "report": "жалоба",
  "abuse": "жалобы",
  "abuse and copyright": "жалобы и авторские права",
  "copied": "скопировано",
  "Copy page link": "Скопировать ссылку на страницу",
  "report this page": "пожаловаться на страницу",
  "made with r1x.lol": "сделано на r1x.lol",
  "unavailable": "недоступно",
  "still free": "ещё свободно",
  "nothing saved yet": "пока ничего не сохранено",
  "Open the editor, customize your page and save it.":
    "Открой редактор, настрой страницу и сохрани её.",
  "open editor": "открыть редактор",
  "back to the page": "вернуться на страницу",

  /* ── landing ────────────────────────────────────────────────────────── */
  "one link.": "одна ссылка.",
  "all of you.": "весь ты.",
  "10 layouts + audio-reactive cards": "10 макетов + аудио-реактивные карточки",
  "{count} layouts + audio-reactive cards":
    "{count} макетов + аудио-реактивные карточки",
  "fourteen ways to look": "четырнадцать способов выглядеть",
  "classic, terminal, poster, cover, canvas, magazine — swap the whole composition without touching your content.":
    "классика, терминал, постер, обложка, канвас, журнал — меняй всю композицию, не трогая контент.",
  "video, music, socials and a pile of effects on a single page. pick a name — everything after that is switches.":
    "видео, музыка, соцсети и куча эффектов на одной странице. выбери имя — дальше всё на переключателях.",
  "no signup wall": "без стены регистрации",
  "see a live page": "посмотреть живую страницу",
  "see who's live": "посмотреть, кто тут живёт",
  "the wall": "стена",
  "the last {count} — saved pages, with their real view counts.":
    "последние {count} — реальные страницы с настоящими счётчиками просмотров.",
  "claim the next name": "занять следующее имя",
  "the wall is still quiet": "на стене пока тихо",
  "the first name is free — the feed starts with it.":
    "первое имя свободно — с него и начнётся лента.",
  "no pages on the wall yet": "на стене пока никого",
  "the wall fills the moment someone claims a name.":
    "стена заполнится, как только кто-то займёт имя.",
  "still curious? build a card in the playground and poke at it.":
    "всё ещё интересно? собери карточку в песочнице и потыкай.",
  "pages already made": "страниц уже создано",
  "ten ways to look": "десять способов выглядеть",
  "classic, terminal, poster, bento, ticket — swap the whole composition without touching your content.":
    "classic, terminal, poster, bento, ticket — меняй всю композицию, не трогая контент.",
  "scroll →": "листай →",
  "built for posting, not for settings": "сделано для публикации, а не настроек",
  "pages made": "страниц создано",
  "links added": "ссылок добавлено",
  "profile views": "просмотров профиля",
  "pick a name": "выбери имя",
  "type it, we check it live.": "введи — проверим на лету.",
  "make it yours": "сделай своим",
  "media, music, colors, effects — all switches.":
    "медиа, музыка, цвета, эффекты — всё переключатели.",
  "post it": "опубликуй",
  "one link in every bio you own.": "одна ссылка во всех твоих био.",
  "quick answers": "быстрые ответы",
  "still curious? open a demo and poke at it.":
    "всё ещё интересно? открой демо и потыкай.",
  "is it free?": "это бесплатно?",
  "yes, the whole thing. a pro tier with your own domain comes later.":
    "да, целиком. pro-тариф со своим доменом будет позже.",
  "can i use my own video?": "можно своё видео?",
  "yes — upload a clip and it loops full screen, muted, on autoplay.":
    "да — загрузи клип, он залупится на весь экран без звука.",
  "can i upload a track?": "можно загрузить трек?",
  "yes. mp3, wav, ogg, m4a or flac up to 25 MB. the player shows a real waveform and sits wherever you drop it.":
    "да. mp3, wav, ogg, m4a или flac до 25 МБ. плеер показывает настоящую волну и встаёт куда поставишь.",
  "can i change my name later?": "можно потом сменить имя?",
  "yes, but old links stop working. pick something you can keep.":
    "да, но старые ссылки перестанут работать. выбери то, что сможешь сохранить.",
  "grab your name": "забери своё имя",
  "one page, one link, and it's all yours.":
    "одна страница, одна ссылка — и всё твоё.",
  "an axven project": "проект axven",
  "abuse, copyright & takedowns —": "жалобы, копирайт и удаление —",
  "live demo · click a handle to switch":
    "живое демо · нажми на ник, чтобы сменить",
  "a whole screen,": "целый экран,",
  "not a thumbnail.": "а не превью.",
  "drop a clip or a still. it fills the page, loops on mute and never asks you to crop it into a square.":
    "закинь клип или фото. оно заполнит страницу, залупится без звука и не попросит обрезать в квадрат.",
  "looping · muted": "луп · без звука",
  "50 MB video": "видео до 50 МБ",
  "15 MB photo": "фото до 15 МБ",
  "your track, on repeat": "твой трек на повторе",
  "upload audio up to 25 MB. real waveform, volume, loop and a play button that matches your palette.":
    "загрузи аудио до 25 МБ. настоящая волна, громкость, луп и кнопка play в цвет палитры.",
  "50+ icons": "50+ иконок",
  "socials, games, music and dev.": "соцсети, игры, музыка и разработка.",
  "hover previews": "превью при наведении",
  "type that fits": "шрифт под тебя",
  "or upload your own woff2.": "или загрузи свой woff2.",
  "live effects": "живые эффекты",
  "views that count": "просмотры, которые считаются",
  "a quiet counter in the corner, or hide it completely.":
    "тихий счётчик в углу — или спрячь его совсем.",
  "badges you earn": "бейджи, которые зарабатываешь",
  "tuned, connected, stylist — pinned to the card, not bought.":
    "tuned, connected, stylist — прикрепляются к карточке, их не купить.",
  "one clean address": "один чистый адрес",
  "r1x.lol/you fits in a bio and sounds good out loud.":
    "r1x.lol/you влезает в био и хорошо звучит вслух.",
  "try it right here": "попробуй прямо здесь",
  "flip a few switches.": "покрути переключатели.",
  "this is the real card, not a screenshot. change the palette, surface and effects — the same controls live in the builder.":
    "это настоящая карточка, а не скриншот. меняй палитру, поверхность и эффекты — те же настройки есть в редакторе.",
  "palette": "палитра",
  "surface": "поверхность",
  "effects": "эффекты",
  "and this is maybe 10% of the editor.":
    "и это примерно 10% редактора.",
  "gradient border": "градиентная рамка",
  "avatar ring": "кольцо аватара",
  "soft halo": "мягкое свечение",
  "3d tilt": "3d-наклон",
  "night drive — demo loop": "night drive — демо-луп",
  "your own track": "твой трек",
  "creator · somewhere online": "криэйтор · где-то в сети",
  "Pause preview": "Поставить превью на паузу",
  "Play preview": "Включить превью",

  /* ── auth ───────────────────────────────────────────────────────────── */
  "your page is where you left it.": "твоя страница там, где ты её оставил.",
  "stay signed in": "оставаться в аккаунте",
  "remember me": "запомнить меня",
  "logging in…": "входим…",
  "no account yet?": "ещё нет аккаунта?",
  "one page, one link. email and password, then the editor.":
    "одна страница, одна ссылка. почта и пароль — дальше редактор.",
  "by registering you accept the": "регистрируясь, ты принимаешь",
  "and the": "и",
  "and i consent to the processing of my personal data.":
    "и согласен на обработку персональных данных.",
  "i accept the": "я принимаю",
  "privacy policy": "политику конфиденциальности",
  "please accept the terms and the privacy policy to log in.":
    "чтобы войти, прими условия и политику конфиденциальности.",
  "i'm {age}+ and i accept the": "мне {age}+, я принимаю",
  "at least 8 characters": "минимум 8 символов",
  "at least 8 characters.": "минимум 8 символов.",
  "continue": "продолжить",
  "sending…": "отправляем…",
  "creating…": "создаём…",
  "create account": "создать аккаунт",
  "already have an account?": "уже есть аккаунт?",
  "back": "назад",
  "next: confirm the code, then accept the terms & privacy policy.":
    "дальше: подтверди код и прими условия и политику.",
  "access code": "код доступа",
  "code from the email": "код из письма",
  "enter the access code you were given.":
    "введи код доступа, который тебе выдали.",
  "a new code is on its way.": "новый код уже в пути.",
  "resend code": "отправить код ещё раз",
  "we sent a 6-digit code to": "мы отправили 6-значный код на",
  "it expires in 10 minutes.": "он действует 10 минут.",
  "guest beta: no email confirmation. the address is only used to sign in later.":
    "гостевая бета: без подтверждения почты. адрес нужен только для входа.",
  "that name belongs to a demo page.": "это имя занято демо-страницей.",
  "that email doesn't look right.": "почта выглядит странно.",
  "wrong email or password.": "неверная почта или пароль.",
  "captcha check failed — try again.": "проверка капчи не прошла — попробуй ещё раз.",
  "couldn't reach the server — try again.": "не удалось достучаться до сервера — попробуй ещё раз.",
  "password needs at least 8 characters.": "паролю нужно минимум 8 символов.",
  "password is too long.": "пароль слишком длинный.",
  "please accept the terms and the privacy policy to create an account.":
    "чтобы создать аккаунт, прими условия и политику конфиденциальности.",
  "an account with that email already exists.":
    "аккаунт с такой почтой уже есть.",
  "that name or email was just taken — try another.":
    "это имя или почта только что заняты — попробуй другое.",
  "couldn't create the account — try again.":
    "не удалось создать аккаунт — попробуй ещё раз.",
  "account created, but signing in failed — log in instead.":
    "аккаунт создан, но войти не вышло — войди вручную.",
  "couldn't sign in — try again.": "не удалось войти — попробуй ещё раз.",
  "too many attempts — try again in {seconds}s.":
    "слишком много попыток — попробуй через {seconds} с.",
  "too many code requests — try again in {seconds}s.":
    "слишком много запросов кода — попробуй через {seconds} с.",
  "too many codes for this address — try again in {seconds}s.":
    "слишком много кодов для этого адреса — попробуй через {seconds} с.",
  "a code was just sent — wait {seconds}s before asking again.":
    "код только что отправлен — подожди {seconds} с.",
  "guest mode doesn't need a code.": "гостевому режиму код не нужен.",
  "guest mode doesn't use a code.": "гостевой режим не использует код.",
  "registration isn't open yet — ask for an access code.":
    "регистрация ещё не открыта — попроси код доступа.",
  "email delivery isn't configured yet — try again later.":
    "отправка писем ещё не настроена — попробуй позже.",
  "couldn't prepare the code — try again.":
    "не удалось подготовить код — попробуй ещё раз.",
  "couldn't send the email — check the SMTP settings and try again.":
    "не удалось отправить письмо — проверь настройки SMTP и попробуй ещё раз.",
  "wrong access code.": "неверный код доступа.",
  "wrong verification code.": "неверный код подтверждения.",
  "couldn't check the code — try again.":
    "не удалось проверить код — попробуй ещё раз.",
  "code expired or missing — request a new one.":
    "код истёк или потерялся — запроси новый.",
  "code expired — request a new one.": "код истёк — запроси новый.",
  "too many wrong attempts — request a new code.":
    "слишком много неверных попыток — запроси новый код.",
  "r1x.lol/{handle} is already taken.": "r1x.lol/{handle} уже занят.",

  /* ── username checks ────────────────────────────────────────────────── */
  "lowercase letters, numbers and dashes. 3–20 characters.":
    "строчные латинские буквы, цифры и дефисы. 3–20 символов.",
  "latin letters only.": "только латинские буквы.",
  "{count} more characters.": "ещё {count} символа.",
  "20 characters max.": "максимум 20 символов.",
  "no dashes at the edges.": "без дефисов по краям.",
  "that one is reserved.": "это имя зарезервировано.",
  "couldn't check right now — signup will verify it.":
    "не удалось проверить — регистрация перепроверит.",
  "this is one of our demo pages.":
    "это одна из наших демо-страниц, а не пользовательская.",
  "thanks — we'll look at r1x.lol/{handle}. if it's urgent, write to":
    "спасибо — мы посмотрим r1x.lol/{handle}. если срочно, напиши на",
  "report @{handle}": "жалоба на @{handle}",
  "already taken.": "уже занято.",
  "it's yours.": "свободно.",

  /* ── profile / report ───────────────────────────────────────────────── */
  "nobody has taken this name yet.": "это имя пока никто не занял.",
  "this page was suspended for breaking the rules.":
    "эта страница заблокирована за нарушение правил.",
  "paused": "приостановлена",
  "this page is temporarily paused. check back later.":
    "эта страница временно приостановлена. загляни позже.",
  "appeal by email": "обжаловать по почте",
  "report sent": "жалоба отправлена",
  "can't report this": "нельзя пожаловаться",
  "this page doesn't exist (anymore).": "этой страницы больше нет.",
  "this page is already unavailable.": "эта страница уже недоступна.",
  "official page": "официальная страница",
  "tell us what's wrong. reports are anonymous unless you're signed in.":
    "расскажи, что не так. жалоба анонимна, если ты не вошёл в аккаунт.",
  "reason": "причина",
  "details (optional)": "детали (необязательно)",
  "send report": "отправить жалобу",
  "false reports are ignored. urgent?": "ложные жалобы игнорируются. срочно?",
  "too many reports from this address — try again later.":
    "слишком много жалоб с этого адреса — попробуй позже.",
  "pick a reason.": "выбери причину.",
  "couldn't save the report — try again.": "не удалось сохранить жалобу — попробуй ещё раз.",
  "links, screenshots, what happened…": "ссылки, скриншоты, что случилось…",

  /* ── cookie banner ──────────────────────────────────────────────────── */
  "cookies & local storage.": "cookie и локальное хранилище.",
  "necessary bits keep you signed in and your edits on this device. page views are counted anonymously on the server. no ads, no third-party trackers.":
    "необходимое держит тебя в аккаунте и хранит правки на устройстве. просмотры считаются анонимно на сервере. без рекламы и сторонних трекеров.",
  "what's stored": "что хранится",
  "essential only": "только необходимое",
  "accept all": "принять всё",
  "no choice yet": "ещё не выбран",
  "all storage": "всё хранилище",

  /* ── editor chrome ──────────────────────────────────────────────────── */
  "editor": "редактор",
  "account": "аккаунт",
  "sections": "разделы",
  "my page": "моя страница",
  "open page": "открыть страницу",
  "admin": "админка",
  "moderation": "модерация",
  "a curator paused it for a day — it comes back on its own.":
    "куратор поставил паузу на сутки — страница вернётся сама.",
  "basics": "основное",
  "colors": "цвета",
  "background": "фон",
  "player": "плеер",
  "card": "карточка",
  "badges": "бейджи",
  "page": "страница",
  "saved": "сохранено",
  "save page": "сохранить",
  "saving…": "сохраняем…",
  "reset": "сбросить",
  "live": "опубликовано",
  "uploading {percent}%": "загрузка {percent}%",
  "found a design saved in this browser — it isn't on the server yet.":
    "нашёл дизайн, сохранённый в этом браузере — на сервере его ещё нет.",
  "restore it": "восстановить",
  "dismiss": "скрыть",
  "your public page is suspended.": "твоя публичная страница заблокирована.",
  "your public page is paused.": "твоя публичная страница приостановлена.",
  "it is hidden from visitors for now.":
    "сейчас она скрыта от посетителей.",
  "everything you saved is still here.":
    "всё, что ты сохранил, на месте.",
  "reason:": "причина:",
  "it broke the rules.": "она нарушила правила.",
  "your data is safe. to appeal, write to":
    "данные целы. для апелляции напиши на",
  "what shows on the card": "что видно на карточке",
  "blue check": "синяя галка",
  "next to your name — hover says you are an official representative":
    "рядом с ником — при наведении написано, что ты официальный представитель",
  "the r1x.lol team grants this tag": "этот тег выдаёт команда r1x.lol",
  "team tags": "теги команды",
  "official r1x.lol representative": "официальный представитель проекта r1x.lol",
  "team tags · {count} granted by admin": "теги команды · выдано: {count}",
  "a team tag or a special badge unlocks the blue check. the owner can hide it, but only you can grant or revoke the mark.":
    "тег команды или особый бейдж открывает синюю галку. владелец может её скрыть, но выдать или забрать отметку можешь только ты.",
  "tag": "тег",
  "addresses in the card": "адреса на карточке",
  "the footer line is built from the chosen addresses. pick a prefix, style and order — it updates live.":
    "строка внизу карточки собирается из выбранных адресов. выбери префикс, стиль и порядок — всё обновляется сразу.",
  "no addresses picked — the footer line stays hidden. use the eye above to add one.":
    "адреса не выбраны — строка внизу скрыта. добавь адрес глазиком выше.",
  "prefix": "префикс",
  "custom prefix": "свой префикс",
  "address style": "стиль адресов",
  "address layout": "расположение адресов",
  "address order": "порядок адресов",
  "plain": "обычный",
  "mono": "моно",
  "pills": "пилюли",
  "tiles": "плитки",
  "accent": "акцент",
  "one line": "в одну строку",
  "stacked": "в столбик",
  "move earlier": "сдвинуть раньше",
  "move later": "сдвинуть позже",
  "matches the footer text": "как обычный текст",
  "address-like": "как адрес",
  "one chip per address": "плашка на каждый адрес",
  "highlighted": "с акцентом",
  "addresses separated by a dot": "адреса через точку",
  "one address per line": "по адресу в строке",
  "background video": "фоновое видео",
  "border tuning": "настройка рамки",
  "card entrance": "появление карточки",
  "card surface": "поверхность карточки",
  "click effect": "эффект клика",
  "corner radius": "скругление углов",
  "cursor trail": "след курсора",
  "cursor tuning": "настройка курсора",
  "fine tuning": "тонкая настройка",
  "font": "шрифт",
  "layout": "макет",
  "link style": "стиль ссылок",
  "name effect": "эффект имени",
  "overlay effect": "эффект поверх",
  "placement": "размещение",
  "play button": "кнопка play",
  "player style": "стиль плеера",
  "quick add": "быстрое добавление",
  "quick looks": "быстрые стили",
  "readability": "читаемость",
  "shape": "форма",
  "strength": "сила",
  /* ── editor presets ─────────────────────────────────────────────────── */
  "avatar, bio, player, links": "аватар, био, плеер, ссылки",
  "just the essentials": "только самое нужное",
  "big avatar, row links": "большой аватар, ссылки в ряд",
  "blocks instead of pills": "блоки вместо пилюль",
  "mono prompt, command links": "моно-промпт, ссылки-команды",
  "oversized name, link grid": "огромное имя, сетка ссылок",
  "identity left, content right": "слева личность, справа контент",
  "grid of profile tiles": "сетка из плиток профиля",
  "two stacked panels": "две панели друг под другом",
  "stub with a perforated divider": "корешок с перфорацией",
  "soft light follows you": "мягкий свет следует за курсором",
  "two rings with lag": "два кольца с задержкой",
  "big bright halo": "большое яркое гало",
  "no cursor effect": "без эффекта курсора",
  "frosted, translucent": "матовое, полупрозрачное",
  "dark and opaque": "тёмное и плотное",
  "border only": "только рамка",
  "almost invisible": "почти невидимое",
  "round and friendly": "круглый и дружелюбный",
  "clean and readable": "чистый и читаемый",
  "terminal energy": "энергия терминала",
  "upload your own": "загрузи свой",
  "no effect": "без эффекта",
  "ice gradient fill": "ледяной градиент",
  "soft neon halo": "мягкое неоновое свечение",
  "rgb split jitter": "rgb-дрожание",
  "moving light sweep": "бегущий блик",
  "clean background": "чистый фон",
  "slow drifting dots": "медленно плывущие точки",
  "faint blueprint lines": "слабые линии сетки",
  "subtle film grain": "лёгкое зерно плёнки",
  "big blurred lights": "большие размытые пятна",
  "follows the preset": "как в пресете",
  "compact and round": "компактные и круглые",
  "full width with arrow": "на всю ширину со стрелкой",
  "title and address": "название и адрес",
  "two columns": "две колонки",
  "wide tiles that fill the row": "широкие плитки на всю строку",
  "no labels": "без подписей",
  "lift": "подъём",
  "underline": "подчёркивание",
  "keep the preset's own hover": "как в пресете",
  "links rise under the cursor": "ссылки приподнимаются под курсором",
  "a soft halo in your colour": "мягкое свечение в твоём цвете",
  "a line under the label": "линия под названием",
  "hover effect": "эффект наведения",
  "text colours": "цвет текста",
  "name colour": "цвет имени",
  "link colour": "цвет ссылок",
  "bio colour": "цвет описания",
  "each one follows the palette until you move it.":
    "каждый следует палитре, пока ты его не сдвинешь.",
  "group — empty means no heading": "группа — пусто значит без заголовка",
  "featured": "закреплена",
  "make featured": "закрепить",
  "icon image": "своя иконка",
  "replace icon": "заменить иконку",
  "pick an image — png, webp or gif": "выбери картинку — png, webp или gif",
  "couldn't save the icon — try a smaller file":
    "не удалось сохранить иконку — попробуй файл поменьше",
  "blob": "капля",
  "hexagon": "шестиугольник",
  "arch": "арка",
  "circle": "круг",
  "squircle": "сквиркл",
  "square": "квадрат",
  "cover bar with a scrubber": "полоса на всю ширину с перемоткой",
  "one line, small controls": "одна строка, маленькие кнопки",
  "spinning record": "крутящаяся пластинка",
  "in card": "в карточке",
  "free": "свободно",
  "top left": "сверху слева",
  "top right": "сверху справа",
  "bottom left": "снизу слева",
  "bottom right": "снизу справа",
  "appear instantly": "появляется сразу",
  "soft fade in": "мягкое проявление",
  "rise from below": "поднимается снизу",
  "zoom in gently": "плавный зум",
  "focus into place": "фокус на место",
  "no click effect": "без эффекта",
  "little light burst": "вспышка света",
  "expanding ring": "расходящееся кольцо",
  "floating little hearts": "всплывающие сердечки",
  "off": "выкл",
  "on hover": "при наведении",
  "lights up when the cursor is near": "загорается рядом с курсором",
  "always": "всегда",
  "keep the light running": "свет бежит постоянно",
  "plain edge": "обычный край",
  "bare avatar": "без кольца",
  "thin rotating dashes": "тонкие вращающиеся штрихи",
  "two stacked rings": "два кольца",
  "ring with orbiting dots": "кольцо с точками на орбите",
  "none": "нет",
  "dashed": "пунктир",
  "double": "двойное",
  "orbit": "орбита",
  "no trail": "без следа",
  "glowing specks": "светящиеся искры",
  "tiny four-point stars": "маленькие звёздочки",
  "soft drifting puffs": "мягкие облачка",
  "ice": "лёд",
  "sky": "небо",
  "ocean": "океан",
  "night": "ночь",
  "aqua": "аква",
  "mint": "мята",
  "lime": "лайм",
  "forest": "лес",
  "gold": "золото",
  "sunset": "закат",
  "wine": "вино",
  "rose": "роза",
  "ice glass": "ледяное стекло",
  "neon": "неон",
  "terminal": "терминал",
  "poster": "постер",
  "dashed ring · live border · soft glow":
    "пунктирное кольцо · живая рамка · мягкое свечение",
  "orbit ring · spotlight · stars": "кольцо-орбита · прожектор · звёзды",
  "mono · grid · zero decoration": "моно · сетка · ноль декора",
  "big type · gold shine · double ring":
    "крупный шрифт · золотой блеск · двойное кольцо",
  /* ── editor control labels ──────────────────────────────────────────── */
  "a floating card with the site favicon, or your own image":
    "плавающая карточка с фавиконом сайта или своим изображением",
  "animated gradient": "анимированный градиент",
  "audio-reactive visuals": "аудио-реактивная графика",
  "audio url": "ссылка на аудио",
  "avatar": "аватар",
  "avatar and name for a second, then the page":
    "аватар и имя на секунду, затем страница",
  "avatar size": "размер аватара",
  "a full photo for the cover, canvas, polaroid and magazine layouts — separate from the avatar.":
    "большое фото для макетов «обложка», «канвас», «полароид» и «журнал» — отдельно от аватара.",
  "card photo": "фото карточки",
  "cover": "обложка",
  "canvas": "канвас",
  "polaroid": "полароид",
  "magazine": "журнал",
  "fill the frame": "заполнить кадр",
  "fit the whole photo": "фото целиком",
  "full photo band on top": "фото-полоса сверху",
  "photo fills the whole card": "фото на всю карточку",
  "framed photo, caption below": "фото в рамке с подписью",
  "editorial photo split": "журнальная раскладка с фото",
  "wall": "стена",
  "rail": "сайдбар",
  "nothing but links, edge to edge": "только ссылки, от края до края",
  "sidebar on the left, links on the right": "панель слева, ссылки справа",
  "no boxes, just words": "без блоков, только слова",
  "all links": "все ссылки",
  "wall and rail lay panels across the page from 1000px and only widen from there.":
    "стена и сайдбар раскладывают панели по всей странице от 1000px и дальше только шире.",
  "photo": "фото",
  "photo framing": "кадрирование фото",
  "scrolling track title": "бегущее название трека",
  "long names slide forward instead of getting cut":
    "длинные названия едут вперёд, а не обрезаются",
  "badge labels": "подписи бейджей",
  "bio": "био",
  "blur": "размытие",
  "blur behind": "размытие позади",
  "browsers may wait for the first click": "браузеры могут ждать первого клика",
  "browser tab title": "заголовок вкладки",
  "card glow, avatar halo and cursor breathe with the track":
    "свечение карточки, аура аватара и курсор дышат в такт треку",
  "card width": "ширина карточки",
  "your addresses": "твои адреса",
  "claim up to {max} usernames — every one opens the same page.":
    "займи до {max} юзернеймов — каждый открывает ту же страницу.",
  "main": "основной",
  "copy": "копировать",
  "open": "открыть",
  "remove": "убрать",
  "replace": "заменить",
  "another name": "ещё имя",
  "show in card": "показывать в карточке",
  "hide from card": "скрыть из карточки",
  "the eye picks which addresses show in the card footer.":
    "глаз отмечает, какие адреса видны в подписи карточки.",
  "this is already your address.": "это уже твой адрес.",
  "added — it opens your page now.":
    "добавлено — адрес уже открывает твою страницу.",
  "removed.": "удалено.",
  "you have used all {max} address slots — remove one to free a slot.":
    "ты занял все {max} слотов адресов — убери один, чтобы освободить слот.",
  "couldn't remove that address.": "не получилось убрать этот адрес.",
  "couldn't save — try again.": "не получилось сохранить — попробуй ещё раз.",
  "color strength": "сила цвета",
  "custom cursor dot": "свой курсор-точка",
  "darken background": "затемнить фон",
  "darken the edges of the page": "затемнить края страницы",
  "darkness": "затемнение",
  "default volume": "громкость по умолчанию",
  "display name": "отображаемое имя",
  "effect strength": "сила эффекта",
  "entrance speed": "скорость появления",
  "favicon emoji": "эмодзи-фавикон",
  "first hue": "первый оттенок",
  "freeze on the current frame": "заморозить на текущем кадре",
  "glow": "свечение",
  "glow behind the avatar": "свечение позади аватара",
  "handle": "адрес",
  "hide it without deleting the track": "спрятать, не удаляя трек",
  "hide the system cursor and draw a glowing dot":
    "спрятать системный курсор и рисовать светящуюся точку",
  "horizontal": "горизонтально",
  "little green status light": "маленький зелёный индикатор",
  "loading curtain": "занавес загрузки",
  "loop the track": "зациклить трек",
  "name in the address": "имя в адресе",
  "name size": "размер имени",
  "off = a thin progress line": "выкл = тонкая линия прогресса",
  "off = icon-only chips": "выкл = только иконки",
  "online dot": "индикатор онлайн",
  "opacity": "прозрачность",
  "part of the stats row": "часть строки статистики",
  "pause video": "пауза видео",
  "progress line": "линия прогресса",
  "pull": "притяжение",
  "reaction strength": "сила реакции",
  "Remove link": "Удалить ссылку",
  "ring speed": "скорость кольца",
  "role": "роль",
  "saturation": "насыщенность",
  "second hue": "второй оттенок",
  "show player": "показывать плеер",
  "show time": "показывать время",
  "hide the player": "скрыть плеер",
  "the track keeps playing with nothing on screen":
    "трек играет, но на экране от него ничего нет",
  "hidden player + no autoplay leaves visitors no button to start the track with — they would hear nothing.":
    "скрытый плеер без автоплея — посетителю нечем запустить трек, он ничего не услышит.",
  "size": "размер",
  "speed": "скорость",
  "stats row": "строка статистики",
  "text": "текст",
  "text size": "размер текста",
  "track title": "название трека",
  "turn off to freeze the background lights":
    "выключи, чтобы заморозить фоновые огни",
  "vertical": "вертикально",
  "view count": "счётчик просмотров",
  "vignette": "виньетка",
  "waveform bars": "полосы волны",
  "width": "ширина",
  "zoom": "зум",
  "granted": "выдан",
  "only the r1x.lol team can grant this.": "выдаёт только команда r1x.lol.",
  "earned automatically from your page. click an earned badge to pin it — up to {max}. with nothing pinned, the first four show up automatically.":
    "бейджи выдаются автоматически за твою страницу. нажми на полученный, чтобы закрепить — до {max}. если ничего не закреплено, показываются первые четыре.",
  "shown before the page — the click is what lets the browser start your track.":
    "показывается перед страницей — клик нужен, чтобы браузер запустил трек.",
  "switch to black theme": "включить чёрную тему",
  "switch to night theme": "вернуть ночную тему",
  "black": "чёрная",
  "this is an official demo page — email us instead.":
    "это официальная демо-страница — напиши нам на почту.",
  "avatar on": "аватар вкл",
  "avatar hidden": "аватар скрыт",
  "looks good": "выглядит хорошо",
  "use {handle}": "взять {handle}",
  "ring color": "цвет кольца",
  "ring color (palette)": "цвет кольца (палитра)",
  "upload": "загрузить",
  "auto keeps each preset's own look — any other style applies to the whole card":
    "auto сохраняет стиль пресета — любой другой стиль применяется ко всей карточке",
  "uploading…": "загружаем…",
  "up to 15 mb": "до 15 МБ",
  "Editor sections": "Разделы редактора",

  /* ── password reset & account deletion ──────────────────────────────── */
  "forgot password?": "забыл пароль?",
  "we'll email you a link to choose a new password.":
    "пришлём на почту ссылку — там выберешь новый пароль.",
  "if an account exists for that address, a link is on its way. it works for 30 minutes.":
    "если на этот адрес есть аккаунт, ссылка уже летит. она действует 30 минут.",
  "didn't get it? check spam, or ask for a new link in a couple of minutes.":
    "не пришло? проверь спам или запроси новую ссылку через пару минут.",
  "back to log in": "вернуться ко входу",
  "send the link": "отправить ссылку",
  "email delivery is off here, so the link can't be sent.":
    "отправка почты здесь выключена, поэтому ссылка не уйдёт.",
  "this link is invalid or has expired.":
    "ссылка недействительна или истекла.",
  "request a new one — it only takes a minute.":
    "запроси новую — это займёт минуту.",
  "request a new link": "запросить новую ссылку",
  "new password": "новый пароль",
  "pick something you haven't used before.":
    "выбери то, что ещё не использовал.",
  "repeat the password": "повтори пароль",
  "passwords don't match.": "пароли не совпадают.",
  "save the new password": "сохранить новый пароль",
  "every other signed-in device is logged out after the change.":
    "после смены пароля все остальные устройства разлогинятся.",
  "this link has already been used or has expired.":
    "эта ссылка уже использована или истекла.",
  "couldn't save the new password — try again.":
    "не вышло сохранить пароль — попробуй ещё раз.",
  "password updated — log in with the new one.":
    "пароль обновлён — войди с новым.",
  "delete your account": "удаление аккаунта",
  "delete account": "удалить аккаунт",
  "the email link is the last confirmation. nothing is removed until you open it.":
    "письмо — последнее подтверждение. ничего не удалится, пока не откроешь ссылку.",
  "your public page and its links": "публичная страница и все ссылки",
  "every uploaded image, video, track and font":
    "все загруженные картинки, видео, треки и шрифты",
  "the account itself — signing in stops working":
    "сам аккаунт — вход перестанет работать",
  "changed your mind? just close this page.":
    "передумал? просто закрой страницу.",
  "check your inbox — the deletion link is on its way.":
    "проверь почту — ссылка на удаление уже летит.",
  "the link works once and expires in an hour.":
    "ссылка одноразовая и действует час.",
  "we'll email a confirmation link to":
    "пришлём ссылку для подтверждения на",
  "send the confirmation link": "отправить ссылку",
  "confirm deletion": "подтверди удаление",
  "one click and the account is gone for good.":
    "один клик — и аккаунта не станет.",
  "this is permanent: the page, the links and every uploaded file are removed immediately.":
    "это навсегда: страница, ссылки и все файлы удалятся сразу.",
  "delete everything": "удалить всё",
  "deleting…": "удаляем…",
  "keep my account": "оставить аккаунт",
  "request a new one from your account page.":
    "запроси новую на странице аккаунта.",
  "account deleted.": "аккаунт удалён.",
  "the page, the links and every uploaded file are gone. thanks for trying r1x.lol.":
    "страница, ссылки и все файлы удалены. спасибо, что попробовал r1x.lol.",
  "back to the start": "на главную",
  "log in to delete your account.": "войди, чтобы удалить аккаунт.",
  "couldn't prepare the link — try again.":
    "не вышло подготовить ссылку — попробуй ещё раз.",
  "couldn't delete the account — try again.":
    "не вышло удалить аккаунт — попробуй ещё раз.",

  /* ── closed beta ─────────────────────────────────────────────────────── */
  "registration is closed for now.": "регистрация пока закрыта.",
  "we're letting people in with invite codes. if you want one, write to":
    "мы пускаем по инвайт-кодам. если нужен код — напиши на",
  "next: enter the access code you were given, then accept the terms.":
    "дальше: введи код доступа и прими условия.",

  // admin + curator panels
  "curator": "куратор",
  "curator view": "панель куратора",
  "lock": "запереть",
  "pages": "страницы",
  "blocked": "заблокирована",
  "open reports": "открытые жалобы",
  "curators": "кураторы",
  "revoke": "снять",
  "needs your call": "нужно твоё решение",
  "mark all seen": "отметить всё прочитанным",
  "block request": "заявка на блокировку",
  "from @{handle}": "от @{handle}",
  "a curator": "куратора",
  "no reason given.": "причина не указана.",
  "approve block": "заблокировать",
  "reject": "отклонить",
  "pause expired": "пауза истекла",
  "the page is live again — block it or dismiss.": "страница снова живая — блокируй или скрой.",
  "block reason": "причина блокировки",
  "block": "заблокировать",
  "unknown": "неизвестно",
  "until": "до",
  "page snapshot at pause time": "снапшот страницы на момент паузы",
  "no name": "без имени",
  "1 link": "1 ссылка",
  "{count} links": "{count} ссылок",
  "link": "ссылка",
  "seen": "видел",
  "reports": "жалобы",
  "open tab": "открытые",
  "resolved tab": "обработанные",
  "dismissed tab": "отклонённые",
  "all": "все",
  "resolved": "обработана",
  "dismissed": "отклонена",
  "nothing here right now.": "здесь пока пусто.",
  "pause": "пауза",
  "block page": "заблокировать страницу",
  "mark handled": "обработано",
  "by": "—",
  "someone": "кем-то",
  "no pages yet.": "страниц пока нет.",
  "mod": "куратор",
  "block requested": "запрошена блокировка",
  "paused {count}× · {reports} reports": "паузили {count}× · жалоб: {reports}",
  "updated": "обновлено",
  "bonus": "бонус",
  "address slots": "слотов адресов",
  "indefinite": "бессрочно",
  "unblock": "разблокировать",
  "restore page": "вернуть страницу",
  "pause reason (optional)": "причина паузы (необязательно)",
  "block reason (optional)": "причина блокировки (необязательно)",
  "remove curator": "снять куратора",
  "make curator": "сделать куратором",
  "reset +{count} address slots": "сбросить +{count} слотов адресов",
  "badges · {count} granted by admin": "бейджи · {count} выдано админом",
  "grant": "выдать",
  "every badge is already granted.": "все бейджи уже выданы.",
  "recent moderation log": "последние действия",
  "nothing yet.": "пока ничего.",
  "appeals go to": "апелляции на",
  "1 report": "1 жалоба",
  "{count} reports": "{count} жалоб",
  "1 earlier report": "ещё 1 жалоба",
  "{count} earlier reports": "ещё {count} жалоб",
  "{count} pages": "{count} страниц",
  "{count} live": "{count} живых",
  "{count} paused": "{count} на паузе",
  "{count} blocked": "{count} заблокировано",
  "{count} curators": "{count} кураторов",
  "{count} open requests": "{count} заявок",
  "1 page": "1 страница",
  "open requests": "открытые заявки",
  "dismiss report": "отклонить жалобу",
  "curators can pause a page for 24 hours, ask you to block it, close reports, and take one +15 address slots perk. only you can block, unblock, grant badges or change roles. every action below is logged.": "кураторы могут скрыть страницу на 24 часа, попросить тебя заблокировать её, закрывать жалобы и разово взять +15 слотов адресов. блокировать, разблокировать, выдавать бейджи и менять роли можешь только ты. каждое действие ниже пишется в лог.",
  "you can pause a page for 24 hours and close reports. blocking is the admin's call: send a request instead. every pause you make shows up in their inbox, and pausing the same page twice raises a block request.": "ты можешь скрыть страницу на 24 часа и закрывать жалобы. блокировка — решение админа: отправь заявку. каждая твоя пауза попадает в его инбокс, а повторная пауза той же страницы превращается в заявку на блокировку.",
  "couldn't load moderation data — is the database running?": "не удалось загрузить данные — база запущена?",
  "nobody yet — grant the role from a page below.": "пока никого — выдай роль из списка страниц ниже.",
  "couldn't load the queue — try again in a minute.": "не удалось загрузить очередь — попробуй через минуту.",
  "the +15 address slots perk": "бонус +15 слотов адресов",
  "one time, on your own page — 15 more usernames you can claim.":
    "разово, на своей странице — ещё 15 юзернеймов, которые можно занять.",
  "taken · +{count} addresses": "получено · +{count} адресов",
  "add +{count} addresses": "добавить +{count} адресов",
  "your requests": "твои заявки",
  "waiting for the admin": "ждёт админа",
  "approved — block was applied": "одобрено — блокировку применили",
  "approved — page later unblocked": "одобрено — страницу потом разблокировали",
  "rejected": "отклонено",
  "the queue is empty. nice.": "очередь пуста. отлично.",
  "this page is already blocked.": "страница уже заблокирована.",
  "paused by the admin indefinitely — they decide when it comes back.": "админ поставил бессрочную паузу — он решит, когда вернуть.",
  "paused until {when}": "пауза до {when}",
  "ask admin to block": "попросить админа заблокировать",
  "the last pause expired — the page is live again.": "прошлая пауза истекла — страница снова живая.",
  "a second pause within 24 hours becomes a block request": "вторая пауза за 24 часа станет заявкой на блокировку",
  "hide the page for 24 hours": "скрыть страницу на 24 часа",
  "pause → block request": "пауза → заявка на блок",
  "pause 24h": "пауза 24 ч",
  "block already requested": "блокировка уже запрошена",
  "last reason: {reason}": "последняя причина: {reason}",
  "no pause on record": "пауз не было",
  "how your actions look to the admin": "как твои действия видит админ",
  "every pause, restore, block request and report you close lands in the admin inbox with your handle and a snapshot of the page. a pause always expires after 24 hours on its own, so the page cannot stay hidden because you forgot about it.": "каждая пауза, возврат, заявка на блокировку и закрытая жалоба попадают в инбокс админа с твоим хендлом и снапшотом страницы. пауза всегда истекает через 24 часа сама, так что страница не останется скрытой из-за забывчивости.",
  "back to the editor": "назад в редактор",
  "signed in as @{handle}": "вошёл как @{handle}",
  "restricted area. enter the password to continue.": "закрытая зона. введи пароль, чтобы продолжить.",
  "admin password": "пароль админа",
  "unlock": "разблокировать",
  "not allowed.": "нельзя.",
  "ADMIN_PASSWORD_HASH is not set in .env.local.": "ADMIN_PASSWORD_HASH не задан в .env.local.",
  "enter the admin password.": "введи пароль админа.",
  "wrong password.": "неверный пароль.",
  "paused a page": "поставил паузу",
  "restored a page": "вернул страницу",
  "blocked a page": "заблокировал страницу",
  "unblocked a page": "разблокировал страницу",
  "asked for a block": "запросил блокировку",
  "approved a block": "одобрил блокировку",
  "rejected a block": "отклонил блокировку",
  "withdrew a block request": "отозвал заявку",
  "marked a report handled": "закрыл жалобу",
  "dismissed a report": "отклонил жалобу",
  "took the +15 address slots": "взял +15 слотов адресов",
  "reset an address-slot bonus": "сбросил бонус слотов адресов",
  "made someone a curator": "выдал роль куратора",
  "removed curator rights": "снял роль куратора",
  "saw an expired pause": "отметил истёкшую паузу",
  "hit the action limit": "упёрся в лимит действий",
  // report reasons (admin + public form)
  "spam, scam or a fake giveaway": "спам, скам или фейковый розыгрыш",
  "pretending to be someone else": "выдаёт себя за другого",
  "harassment or threats": "травля или угрозы",
  "illegal content": "незаконный контент",
  "copyright or trademark": "авторские права или товарный знак",
  "something else": "что-то другое",
  // shop
  "shop": "магазин",
  "store": "магазин",
  "your page": "ваша страница",
  "search the shop": "поиск по магазину",
  "clear the search": "сбросить поиск",
  "nothing matches “{query}”": "ничего не найдено по «{query}»",
  "remove the r1x.lol badge": "убрать значок r1x.lol",
  "branding": "брендинг",
  "the line under your public card": "та самая строка под карточкой",
  "active": "активно",
  "active on your page. the badge is gone.": "включено. значка на странице больше нет.",
  "pay once, keep forever": "платишь один раз — навсегда",
  "gone from your public page": "исчезает с публичной страницы",
  "stays gone after every edit": "не возвращается после правок",
  "one payment, no subscription": "один платёж, без подписки",
  "turn the badge back on": "вернуть значок",
  "buy for {price}": "купить за {price}",
  "demo checkout — no money is taken yet": "демо-оплата — деньги пока не списываются",
  "share": "поделиться",
  "view": "открыть",
  "preview": "превью",
  "home": "главная",

  // — stickers —
  "stickers": "стикеры",
  "images and gifs pinned to the background, behind the card. drag one in the preview to move it.":
    "картинки и гифки на фоне, за карточкой. перетащи стикер в превью, чтобы сдвинуть.",
  "edit sticker": "изменить стикер",
  "float": "покачивание",
  "slow bobbing": "медленно покачивается",
  "rotate": "поворот",
  "up to {max} stickers": "до {max} стикеров",
  "that file is heavy — animated gifs slow the page down":
    "файл тяжёлый — анимированные гифки замедляют страницу",

  // — text animation —
  "text animation": "анимация текста",
  "how the text arrives when the page opens. pick what it applies to below.":
    "как текст появляется при открытии страницы. ниже выбери, к чему это применяется.",
  "typing": "печать",
  "fade in": "проявление",
  "rise": "подъём",
  "focus": "фокус",
  "word by word": "по словам",
  "text just appears": "текст просто появляется",
  "letters land one by one": "буквы печатаются по одной",
  "softly fades up": "мягко проявляется",
  "slides up from below": "выезжает снизу",
  "sharpens out of a blur": "выходит из размытия",
  "each word pops in": "каждое слово всплывает",
  "description": "описание",
  "all text": "весь текст",

  // — location & time —
  "location & time": "геометка и время",
  "both are off by default. nothing about you is shown until you turn a line on.":
    "по умолчанию выключено — пока не включишь, о тебе ничего не показывается.",
  "show location": "показывать геометку",
  "city and country on the card": "город и страна на карточке",
  "city": "город",
  "country": "страна",
  "moscow": "москва",
  "russia": "россия",
  "show local time": "показывать местное время",
  "a live clock with a timezone label": "живые часы с часовым поясом",
  "timezone": "часовой пояс",
  "use mine": "взять мой",
  "an empty timezone follows the visitor's clock. timezones look like Europe/Moscow.":
    "пустой часовой пояс — время посетителя. формат: Europe/Moscow.",
  "where it sits": "где это стоит",
  "own line": "своя строка",
  "chip": "плашка",
  "own line and chip move the place and clock out of the counters into a block above them.":
    "своя строка и плашка выносят место и часы из счётчиков в отдельный блок над ними.",
  "pin icon": "иконка пина",
  "turn off for plain words": "выключи, чтобы остались просто слова",
  "emoji instead of the pin": "эмодзи вместо пина",
  "based in": "сейчас в",

  // — avatar rings —
  "solid line with a glow": "плотная линия со свечением",
  "sweep": "комета",
  "gradient arc chasing the circle": "градиентная дуга обегает круг",
  "pulse": "пульс",
  "rings that ripple outward": "кольца расходятся волной",
  "triple": "триплекс",
  "three rings at different speeds": "три кольца с разной скоростью",
  "sparkle": "искры",
  "twinkling stars around it": "мерцающие звёздочки вокруг",
  "corners": "уголки",
  "your frame": "свой ободок",
  "upload a transparent png or gif": "загрузи прозрачный png или gif",
  "use a png or gif with a transparent middle. size above 100% lets the frame hang past the photo.":
    "png или gif с прозрачной серединой. размер больше 100% выпускает ободок за пределы фото.",
  "frame size": "размер ободка",
  "frame spin": "вращение ободка",
  "frame behind the photo": "ободок за фото",
  "for frames that are painted, not cut out":
    "для рамок, которые рисуют поверх, а не вырезают",
  "pick an image — png, webp or gif with transparency":
    "выбери картинку — png, webp или gif с прозрачностью",
  "couldn't save the frame — try a smaller file":
    "не удалось сохранить ободок — попробуй файл поменьше",
  "photo-style corner brackets": "рамка-уголки как у фото",

  // — badge tiers & descriptions —
  "common": "обычный",
  "rare": "редкий",
  "epic": "эпический",
  "legendary": "легендарный",
  "special": "особый",
  "made r1x.lol": "сделал r1x.lol",
  "runs the moderation desk": "держит модерацию",
  "part of the r1x.lol team": "в команде r1x.lol",
  "helped test the closed beta": "помог тестировать закрытую бету",
  "add your first link": "добавь первую ссылку",
  "add a track to the player": "добавь трек в плеер",
  "write a bio of 80+ characters": "напиши био от 80 символов",
  "3 or fewer links and no player": "3 ссылки или меньше и без плеера",
  "use your own background image or video": "своя картинка или видео на фон",
  "pick a name effect": "выбери эффект имени",
  "customize the card surface, font or background fx": "настрой поверхность карточки, шрифт или эффект фона",
  "collect 6 or more links": "собери 6 ссылок или больше",
  "set your own tab title or favicon": "свой заголовок вкладки или фавикон",
  "pick a click effect": "выбери эффект клика",
  "turn on the loading curtain": "включи занавес загрузки",
  "avatar, bio, a track and 4+ links": "аватар, био, трек и 4+ ссылки",
  "quietly good — under 100 views": "тихо и хорошо — меньше 100 просмотров",
  "claim a 3–4 character handle": "займи ник из 3–4 символов",
  "50 profile views": "50 просмотров профиля",
  "500 profile views": "500 просмотров профиля",
  "5,000 profile views": "5 000 просмотров профиля",
  "50,000 profile views": "50 000 просмотров профиля",
};

export function tr(
  locale: Locale,
  text: string,
  vars?: Record<string, string | number>,
): string {
  let out = locale === "ru" ? (RU[text] ?? text) : text;
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      out = out.replaceAll(`{${key}}`, String(value));
    }
  }
  return out;
}
