import unittest
import engine

class ReaderTests(unittest.TestCase):
    def test_notice(self):
        result = engine.analyze("Please pay £45 by 20 September 2027. A late fee of £10 may apply.")
        self.assertEqual(result["money"],["£45","£10"])
        self.assertEqual(result["dates"],["20 September 2027"])
        self.assertTrue(result["cautions"])
        self.assertTrue(result["actions"])

    def test_deadlines(self):
        self.assertEqual(engine.analyze("ten (10) days or fifteen (15) days")["dates"], ["ten (10) days", "fifteen (15) days"])

    def test_quote(self):
        self.assertIn("£45",engine.answer("Please pay £45 by Friday.","How much do I pay?"))

    def test_absent(self):
        self.assertEqual(engine.analyze("Welcome to the garden.")["money"],[])
