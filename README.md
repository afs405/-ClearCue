# ClearCue

A private-by-default English document reader. Paste text or load a PDF or TXT file. Try the sample, select Simplify document, then ask when payment is due. Save notes downloads a plain text file. The speaker uses installed English voices where available.

## Windows
Extract the whole ZIP. Double-click Start ClearCue.cmd. Keep the console open until you finish. Close it to stop the server.

## Other devices or manual start
Use Python 3.10 or later. From the project folder run

    python -m pip install -r requirements.txt
    python launch.py

The pypdf dependency is only needed for PDFs. Use text-based, unlocked PDFs of up to 100 pages, 10 MB and 100,000 characters. Scans need text recognition first. Check extracted text before continuing.

## Optional AI
Local mode uses sentence matching, vocabulary replacements and a glossary. It can miss details, particularly in contracts. Always check the original. There is no account or document database.

For generative summaries and Q&A set OPENAI_API_KEY in the environment before starting the app. Never commit a key to Git. OPENAI_MODEL optionally overrides gpt-4.1-mini. Click Local mode, read the notice and enable OpenAI. Each summary and question sends the document text to OpenAI. Usage may cost money. Keep confidential documents local. Switching modes affects future requests. Return to Edit document to regenerate a summary.

## Development
Run python -m unittest to test the offline engine. Run python server.py --port 8792 for a fixed local address. Keep this server on your own computer. It is not intended for public hosting.

The app uses Python, browser JavaScript and CSS. server.py handles local requests, engine.py extracts key sentences and model.py provides optional model calls. No documents or credentials belong in the repository.
