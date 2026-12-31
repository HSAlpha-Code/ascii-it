module.exports = [
  {
    slug: 'discord-ascii-art',
    id: 'discord',
    icon: 'MessageSquareText',
    name: 'Discord ASCII art',
    title: 'Discord ASCII Art Generator',
    heading: 'ASCII art for',
    accent: 'Discord',
    description:
      'Turn a photo into a Discord code block. Preview the text, fit it under 2,000 characters and copy it with spacing intact. Free, with no uploads.',
    lead: 'Make a picture that fits in one message. We include the code block and keep the whole thing within 2,000 characters.',
    label: '# general',
    action: 'Copy for Discord',
    width: 40,
    max: 80,
    tip: 'How to paste ASCII art into Discord',
    steps: [
      [
        'Pick a close-up',
        'A face, pet or bold logo is easier to recognize in a small message than a group photo. A square crop leaves more room for detail.',
      ],
      [
        'Check the character count',
        'We count spaces, line breaks and the opening and closing backticks. A tall photo can hit the limit early, so the result may be narrower than your setting.',
      ],
      [
        'Paste the whole block',
        'Paste into an empty message, including both lines of backticks. Send any caption separately. If lines wrap on a phone, try 28 columns or send a PNG.',
      ],
    ],
  },
  {
    slug: 'github-readme-ascii-art',
    id: 'github',
    icon: 'BookOpen',
    name: 'GitHub README art',
    title: 'GitHub README ASCII Art Generator',
    heading: 'ASCII art for',
    accent: 'GitHub',
    description:
      'Convert a logo or photo to an ASCII art block for your GitHub README. Adjust the width and copy ready-to-paste Markdown with code fences.',
    lead: 'Turn a logo or portrait into a Markdown code block. Copy it straight into your profile or project README.',
    label: 'README.md',
    action: 'Copy Markdown',
    width: 72,
    max: 120,
    tip: 'How to put ASCII art in a README',
    steps: [
      [
        'Start with a silhouette',
        'Logos with a clear outline work well. Try 60 to 72 columns for a project header. Reduce the width if you need horizontal scrolling to see it.',
      ],
      [
        'Leave a blank line',
        'In README.md, paste the block on a new line with a blank line above and below it. The included backticks keep Markdown from interpreting stars and other characters.',
      ],
      [
        'Check the preview',
        'Review the rendered tab before committing. Add a plain-language caption so the artwork makes sense to someone using a screen reader. Use a PNG with alt text for very large designs.',
      ],
    ],
  },
  {
    slug: 'terminal-ascii-art',
    id: 'terminal',
    icon: 'Terminal',
    name: 'Terminal ASCII art',
    title: 'Image to Terminal ASCII Art Generator',
    heading: 'ASCII art for',
    accent: 'the terminal',
    description:
      'Make a plain-text ASCII banner from an image for your terminal. Set a column limit, preview the characters and copy without Markdown or escape codes.',
    lead: 'Create a plain-text banner for a shell or command-line app. Choose a column limit and copy just the characters.',
    label: '~/banner.txt',
    action: 'Copy plain text',
    width: 79,
    max: 160,
    tip: 'How to display an ASCII banner in a terminal',
    steps: [
      [
        'Leave one column free',
        'For an 80-column window, try 79 characters. This leaves room at the right edge for terminals that wrap as soon as the last column fills.',
      ],
      [
        'Save it as text',
        'Paste the art into a plain-text editor and save it as banner.txt. Avoid pasting art into a live shell prompt where punctuation can be interpreted as commands.',
      ],
      [
        'Print the file',
        'In the folder containing your file, run <code>cat banner.txt</code> on macOS or Linux, or <code>Get-Content banner.txt</code> in PowerShell. Use a monospaced font and disable line wrapping.',
      ],
    ],
  },
  {
    slug: 'transparent-ascii-png',
    id: 'png',
    icon: 'Image',
    name: 'Transparent PNG',
    title: 'Transparent ASCII Art PNG Generator',
    heading: 'Transparent',
    accent: 'ASCII PNG',
    description:
      'Convert your image to ASCII art with a transparent background. Pick a character color and download a 2,560 px PNG for slides, designs or social posts.',
    lead: 'Layer text art over any background. Pick an ink color and save a transparent PNG with the spacing locked in.',
    label: 'Artwork.png',
    action: 'Download PNG',
    width: 112,
    max: 240,
    tip: 'How to use a transparent ASCII PNG',
    steps: [
      [
        'Choose the ink',
        'The checkerboard shows transparent areas. Choose dark ink for light slides or white ink for a dark background. Only the characters appear in the file.',
      ],
      [
        'Balance size and detail',
        'Try 60 columns for a small sticker and 120 or more for a poster. The longest side stays at 2,560 pixels. Fewer columns make each character larger.',
      ],
      [
        'Keep the transparency',
        'Place the downloaded PNG directly in your design. Converting it to JPEG fills the background, and a screenshot captures the checkerboard. For a larger file, the full editor supports 3,840 pixels.',
      ],
    ],
  },
]
