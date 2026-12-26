import webbrowser
from server import Handler, ThreadingHTTPServer

if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        address = f"http://127.0.0.1:{server.server_port}/"
        print("ClearCue is running at", address)
        print("Keep this window open. Press Ctrl+C to stop ClearCue.")
        webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
