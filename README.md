<p align="center"><img src="public/logo.svg" width="72" alt=""></p>
<h1 align="center">ClearCue</h1>
<p align="center">Find the deadline, the amount and the next step in a complicated letter.</p>
<p align="center"><a href="https://afs405.github.io/-ClearCue/"><strong>Open the free reader</strong></a> · <a href="https://github.com/afs405/-ClearCue/archive/refs/heads/main.zip">Download for desktop</a> · <a href="ROADMAP.md">Roadmap</a></p>

![ClearCue in light mode with text entry, file upload and reading controls](docs/reader.png)

## Try it in a minute

1. Open the [browser demo](https://afs405.github.io/-ClearCue/) and choose **Try a sample → Parking permit renewal**.
2. Select **Simplify document** and then **Compare with original**.
3. Ask **When do I pay?** Check the answer against the letter. The payment deadline is 20 September, ten days before the permit expires.

| Original wording | ClearCue in local mode |
| --- | --- |
| You are required to remit payment of £45 no later than 20 September 2027 to renew your permit. | You must pay £45 by 20 September 2027 to renew your permit. |
| Please arrive 15 minutes prior to your appointment. | Please arrive 15 minutes before your appointment. |
| We are writing to inform you that your refund of £68 has been approved. | Your refund of £68 has been approved. |

![Dark mode showing the fictional permit letter alongside the summary and actions](docs/compare.png)

## Install for free

Open [ClearCue](https://afs405.github.io/-ClearCue/) in your browser and wait for **Ready offline** below the editor. The first visit downloads the reader and English recognition tools. No account, API key or subscription is needed for the web app.

- **Android, Chrome or Edge on a computer** — Select **Install ClearCue** below the editor and follow the prompt.
- **iPhone or iPad** — Open the site in Safari, tap **Share → Add to Home Screen**, then **Add**.

Open the installed app once while connected. Wait for **Ready offline** before disconnecting. If your browser clears site data, reconnect to prepare the offline files again.

## Read a letter

Choose **Upload file** for a PDF, JPG, PNG or TXT file. For a printed letter, select **Scan → Open camera**, allow camera access, then **Take photo → Read page**. You can also choose a saved photo. Use good light, keep the page upright and include every corner.

Check the extracted text before selecting **Simplify document**. Recognition can confuse numbers and miss handwriting or text in pictures. The reader accepts up to 10 MB and 100,000 characters. Use unlocked PDFs of up to 100 pages, including at most ten image-only pages. Split longer scans into smaller files.

## Adjust the reader

Open **Aa** for text size, font, colour tint, spacing, contrast and speed. The ruler follows the pointer or a tap. Move it with Alt + Up or Alt + Down. Turn off high contrast to use colour tints.

Select **Read aloud** to hear the summary with a local English voice. Devices that report word positions highlight each word. Others show the current phrase. **Follow words silently** highlights at your chosen speed without a voice. Press Escape or Stop to finish.

## Pick a reading mode

| | Web app | Desktop local | Desktop AI |
| --- | --- | --- | --- |
| Paste text or open TXT | Yes | Yes | Yes |
| Read text-based PDFs | Yes | Yes | Yes |
| Scan printed English | Yes | Yes | Yes |
| How it works | Rules in JavaScript | Rules in Python | OpenAI Responses API |
| Questions | Matching passages | Matching passages | Generated answers |
| API key | No | No | Required |

All modes offer light and dark themes, high contrast, three text sizes, extra spacing and downloadable notes. Read aloud uses a local English voice when the device provides one. The comparison view stacks on small screens.

**Check important details.** The local reader selects sentences and replaces common formal phrases. It can miss exceptions or flag irrelevant passages. AI can also make mistakes. Use the original document to confirm deadlines and obligations.

## Run on your computer

Download and extract the [ZIP](https://github.com/afs405/-ClearCue/archive/refs/heads/main.zip). Use Python 3.10 or newer. Open a terminal in the extracted folder.

~~~sh
python -m pip install -r requirements.txt
python launch.py
~~~

On Windows, you can also double-click **Start ClearCue.cmd**. Keep its window open while you read. Close the window to stop the local server. On macOS or Linux, use python3 if needed.

The desktop server includes a Python fallback for text-based PDFs. Check the extracted wording before continuing, especially on pages with tables or columns.

### Optional AI

Run **Start with AI.cmd** on Windows or use the command below. Enter your own API key at the hidden prompt. You can leave it blank to stay local.

~~~sh
python launch.py --ai
~~~

Click **Local mode** and enable **Use OpenAI for this session**. Try a fictional sample first. Turn AI off from the same menu. Existing summaries do not change until you run them again.

The server also accepts OPENAI_API_KEY from the environment. OPENAI_MODEL overrides the default gpt-4.1-mini. Choose a model that supports structured outputs. API charges may apply. Never put keys in browser code or commit them to Git.

### Privacy

The web app processes documents in your browser. It caches the app and scanner files for offline use. [PDF.js and Tesseract.js](public/vendor/README.md) run on your device. A photo taken inside the app is held in memory for recognition. Your phone may save its own copy if you use a system camera app. Desktop local mode sends text only to the loopback server on your computer. ClearCue saves reading preferences in the browser and does not keep a document history. Notes you download remain on your device.

In AI mode the app sends the extracted text to OpenAI for each summary and again with each question. Requests set store to false. This does not guarantee zero provider retention. Only use documents you have permission to share. Keep the local server off public networks.

## Development

The interface uses HTML, CSS and browser JavaScript. The desktop server uses Python and pypdf. No front-end build dependencies are required.

| File | Responsibility |
| --- | --- |
| [public/app.js](public/app.js) | Input, comparison, speech and notes |
| [public/offline.js](public/offline.js) and [engine.py](engine.py) | Browser and desktop sentence selection |
| [server.py](server.py) | Loopback API, validation and PDF extraction |
| [model.py](model.py) | Optional structured AI requests |
| [build_demo.py](build_demo.py) | Generates the Pages entry point from the shared HTML |

After changing public assets, the manifest or the service worker, run python build_demo.py. This updates the Pages entry point and offline cache version. For a local preview run python -m http.server 8080 --bind 127.0.0.1 from the repository folder and open http://127.0.0.1:8080/. Opening index.html directly disables scanning and offline installation. Run the checks with Python and Node.js 22.

~~~sh
python -m unittest -v
python build_demo.py --check
node test_offline.cjs
node test_install.cjs
~~~

[GitHub Actions](https://github.com/afs405/-ClearCue/actions/workflows/checks.yml) runs these checks on pushes and pull requests. The AI tests simulate responses and require no API key.

Found a problem? [Open an issue](https://github.com/afs405/-ClearCue/issues/new) with a fictional example, expected result, actual result and browser version. Leave out personal documents, names, addresses and API keys.

Built by [Ahmad Faisal Saqib](https://afs405.github.io/afs/).
