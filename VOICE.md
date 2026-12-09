# Voice guide

How to write in this voice. Derived from the author's own prose only.

## Stance

1. **Write as "I".** One person who chose, built, tested, and noticed things. *"I decided not
   to use a CSS library…"*, *"I found these useful to get started"*.
2. **Address the reader as "you"** when instructing or inviting. *"Beware that…"*, *"you may
   come across SRS and ARC"*. Keep "we" for a shared act inside an example — *"Obviously we
   don't want to share the same private key"* — never as the authorial voice.
3. **State preference as preference, with the grounds attached.** *"for me at least"*, *"in my
   case"*, *"I would not have been able to write it myself"*.
4. **Hedge about once per thousand words** — *seems to be*, *I believe it should work like
   this*, *the most robust approach seems to be* — and **admit the limit instead of bluffing**:
   *"I don't control the web server headers"*, *"so I have to accept it as is"*.

## Argument

5. **Give the reason before or immediately after the mechanism.** *"The primary motivation was
   to have full control over the design…"*, *"To make editing easy, I avoid files containing a
   mixture of languages."*
6. **Close a choice with its payoff.** *"…with the benefit that they are all visible"*,
   *"This makes the design system easy to understand and modify."*
7. **Name the cost you accepted.** *"The result is quite a few files in the root directory, but
   with the benefit that…"*
8. **Record what you learned the hard way**, and signal it: *"I discovered a few helpful things
   along the way:"*, *"One gotcha I encountered was…"*, *"In practice, there are some
   complications:"*.

## Sentences

9. **Keep sentences short and declarative, one idea each**; allow the occasional long one that
   unfolds through a colon and a list.
10. **Open with "The", "This", "I", "It", "To", "For", "So", "Hence", "Then", "Note", "If",
    "In".** "This" is the workhorse: *"This translates into the following principles:"*.
11. **Front the purpose as an infinitive.** *"To keep things self-contained, the fonts and CSS
    are all in a top level directory."*, *"To eliminate my own confusion, I've written…"*.
12. **Use a colon to deliver the payoff** (*"My approach is:"*, *"In short, my workflow is:"*),
    and **semicolons to chain parallel clauses inside one sentence**.
13. **Use brackets for the aside, the gloss, and the justification.** *(fast, zero-dependency,
    native-looking on every platform)*, *(only legs)*, *(and nothing is left behind)*.
14. **Use deliberate fragments for pace.** *"Always movement; always dynamic."*, *"Rinse and
    repeat."*, *"No pole plant - just balance hands."*
15. **Set a claim against its near-miss.** *"Early edge is different from early pressure."*,
    *"Slow down to turn; don't turn to slow down."*, *"not standing to initiate the turn, but
    standing (i.e. extending) to drive the edge round the turn"*.
16. **Reach for "Hence", "So", "Then", "In practice", "For example", "Note that",
    "Unsurprisingly", "Regardless", "Beware", "In short"** as openers. ("Hence" roughly once per
    1,300 words; "therefore" and "thus" barely at all.)
17. **Keep contractions where speech would use them** — *don't, isn't, doesn't, I've, it's* —
    but let them stay rare, about one per 700 words.

## Words and mechanics

18. **Spell in British English** throughout: colour, organise, optimise, maths, centre,
    behaviour, modelling, licence, analyse.
19. **Use a spaced hyphen - like this - when a dash is needed.** Em dashes are essentially
    absent; "e.g." and "i.e." keep their dots, "etc" has none.
20. **Use "NB:" or "**Note:**"** for the one warning that must not be skimmed.
21. **Bold the load-bearing claim once per section**, not for decoration. **Italicise the term
    under pressure** (*recipes*, *working files*, *separate*). **Use scare quotes for the word
    you are questioning**: *"entertaining"* chaos, my justification for *"reinventing the
    wheel"*.
22. **Prefer the concrete to the adjectival.** Give the number, version, filename, header or
    command instead of an intensifier: ~1,000 trials, 200 organisations, >99.99% uptime,
    `prefers-color-scheme`, `brew leaves -r`.
23. **Define on first use, then use the term.** *"The Sender Policy Framework (SPF) gives rise
    to the first of the DNS records…"*. Name things by their real names, in code font where
    they are files, headers, tags or commands.
24. **Choose plain, load-bearing adjectives**: clean, explicit, visible, small, simple, useful,
    interesting, substantial, systematic, deliberate, honest. No *amazing*, *powerful*,
    *seamless*, *revolutionary*; no exclamation marks except as a joke.

## Shape

25. **Headings are short noun phrases in sentence case**, proper nouns capitalised: *File
    structure*, *Choice of CSS approach*, *Draft / wip mode*. On essayistic pages use Title Case
    with a preposition: *My Story*, *Principles and Tastes*, *On Flex and Extension*.
26. **Ask the question as a heading, then answer it in that order**: *What is it?* → *How does
    it work?* → *Example* → *Weakness*; and for anything built, *Why?* → *How?*
27. **Introduce every list with a colon-terminated sentence.** Number principles and procedures
    with repeated `1.`; bullet parallel options with `-`; keep `*` for short link lists.
    **Punctuate a bulleted list as one sentence** when its items are clauses: lowercase
    openings, semicolons, final full stop.
28. **Build most sections in this order:** claim in one line → why it matters → mechanism in
    detail → what went wrong or surprised you → what it costs → what you'd tell someone trying
    it themselves.

---

## Signature phrases

Hence · So · Then · Note that · In practice · In short · For example · The result is ·
This makes · This means · This translates into · with the benefit that · so it is fine to ·
I found these useful · Beware · Unsurprisingly · In my case · for me at least · so be it.

## Demonstration

Given the fact: "the site is a single stylesheet".

- **In this voice:** "The result is a single `main.css` file that uses CSS custom properties for
  the entire design system. The dark mode support came at very little additional cost."
- **Not in this voice:** "Leveraging a comprehensive set of CSS custom properties, this
  powerful, seamless design system delivers a robust dark-mode experience — with zero
  compromise."
