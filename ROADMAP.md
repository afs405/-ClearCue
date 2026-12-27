# ClearCue roadmap

The main question is whether a reader can identify what they need to do and check the source without losing their place.

## Available now

- [x] Browser demo with three fictional letters and no API key.
- [x] Original and simplified text together, with a stacked view on phones.
- [x] Dark mode, contrast, spacing, text size and local speech controls.
- [x] Desktop PDF reader and optional OpenAI integration with simulated tests.
- [x] Automated checks for document analysis and request handling.

## Next priorities

1. **Verify AI with fictional documents.** Run the three samples with a configured account. Check the amount, payment deadline, expiry date and late fee separately. Confirm that an unanswered question gets no invented answer. Record failures without logging the API key.
2. **Make answers traceable.** Link each date, amount and action to its original sentence. Let keyboard users move between the summary and source and return to the same place.
3. **Test with readers.** Ask five volunteers to find the permit payment date and explain the late fee. Aim for four correct answers without help in under a minute. Use fictional letters and keep feedback anonymous.
4. **Expand accessibility coverage.** Check keyboard focus, screen-reader labels, high contrast, text at 200% zoom and 320-pixel screens. Add browser tests to continuous integration.

## Later experiments

- Compare browser and desktop results on the same collection of synthetic letters.
- Add optional local text recognition for scans. Mark uncertain passages and let readers correct them before analysis.
- Explore additional languages with fluent reviewers and separate test cases for dates and currencies.

These are planned experiments. No personal documents are needed for testing.
