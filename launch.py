import argparse
import getpass
import os
import webbrowser
from server import Handler, ThreadingHTTPServer

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Launch ClearCue locally")
    parser.add_argument("--ai", action="store_true", help="Ask for a session-only OpenAI API key")
    if parser.parse_args().ai and not os.getenv("OPENAI_API_KEY", "").strip():
        print("Optional OpenAI mode. API charges may apply. Leave blank to stay local.")
        os.environ["OPENAI_API_KEY"] = getpass.getpass("API key (hidden): ").strip()
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        address = f"http://127.0.0.1:{server.server_port}/"
        print("ClearCue is running at", address)
        print("Keep this window open. Press Ctrl+C to stop ClearCue.")
        webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
