# Markdown in ReportPortal

<!-- Generated from markdownSupport.json by markdownSupport.test.jsx. Do not edit by hand. -->

What ReportPortal renders in markdown content. Single source for the showcase page (markdownShowcase.md), the tests (markdownSupport.test.jsx) and the documentation. Each example is rendered by MarkdownViewer in the tests and must give the stated result.

## Where markdown is rendered

| Where                                    | Markdown                                                                                                                                                                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Launch, suite and test item descriptions | always                                                                                                                                                                                                                                                      |
| Defect comments                          | always                                                                                                                                                                                                                                                      |
| Log messages                             | when the markdown mode (the M button in the log view) is on: then every log message is rendered as markdown; when it is off, messages are plain text. The !!!MARKDOWN_MODE!!! prefix that reporter helpers add is removed from the shown text in both modes |

## Results

| Result        | Meaning                              |
| ------------- | ------------------------------------ |
| `rendered`    | applied as formatting                |
| `highlighted` | code block shown with syntax colours |
| `plain`       | code block shown without colours     |
| `text`        | shown as text, not applied           |

## Summary

| Feature                               | Id                                | Result        |
| ------------------------------------- | --------------------------------- | ------------- |
| Bold                                  | `bold`                            | `rendered`    |
| Italic                                | `italic`                          | `rendered`    |
| Bold and italic                       | `bold-italic`                     | `rendered`    |
| Strikethrough                         | `strikethrough`                   | `rendered`    |
| Inline code                           | `inline-code`                     | `rendered`    |
| Line break inside a paragraph         | `line-break`                      | `rendered`    |
| Escaped markdown characters           | `escaping`                        | `rendered`    |
| Headings                              | `headings`                        | `rendered`    |
| Bulleted list, nested                 | `unordered-list`                  | `rendered`    |
| Numbered list                         | `ordered-list`                    | `rendered`    |
| Task list                             | `task-list`                       | `rendered`    |
| Quote, nested                         | `blockquote`                      | `rendered`    |
| Horizontal rule                       | `horizontal-rule`                 | `rendered`    |
| Link                                  | `link`                            | `rendered`    |
| Bare URL                              | `autolink`                        | `rendered`    |
| Image                                 | `image`                           | `rendered`    |
| Table with column alignment           | `table`                           | `rendered`    |
| Fenced block with a language          | `code-language`                   | `highlighted` |
| Fenced block with a language: JSON    | `code-language-json`              | `highlighted` |
| Fenced block without a language       | `code-no-language`                | `plain`       |
| Error block                           | `code-error`                      | `plain`       |
| Fenced block with an unknown language | `code-unknown-language`           | `highlighted` |
| Indented code block                   | `code-indented`                   | `plain`       |
| HTML inside a code block              | `code-html-inside`                | `highlighted` |
| `<br>`                                | `html-br`                         | `rendered`    |
| `<details>` and `<summary>`           | `html-details`                    | `rendered`    |
| `<kbd>`                               | `html-kbd`                        | `rendered`    |
| `<sub>` and `<sup>`                   | `html-sub-sup`                    | `rendered`    |
| Inline style                          | `html-span-style`                 | `text`        |
| `<style>` block                       | `html-style-block`                | `text`        |
| `<img>` tag                           | `html-img`                        | `text`        |
| `<a>` tag                             | `html-link`                       | `text`        |
| `<b>`, `<i>`, `<u>`, `<font>`         | `html-formatting-tags`            | `text`        |
| HTML table                            | `html-table`                      | `text`        |
| `<script>`                            | `html-script`                     | `text`        |
| Allowed tag with an attribute         | `html-allowed-tag-with-attribute` | `text`        |
| Selenium message                      | `output-selenium`                 | `text`        |
| JUnit assertion                       | `output-junit`                    | `text`        |
| Java constructor frame                | `output-java-frame`               | `text`        |
| XML in an assertion                   | `output-xml`                      | `text`        |

## Text formatting

### Bold

Id: `bold`. Result: `rendered`.

```markdown
**bold text**
```

### Italic

Id: `italic`. Result: `rendered`.

```markdown
_italic text_
```

### Bold and italic

Id: `bold-italic`. Result: `rendered`.

```markdown
**_bold and italic_**
```

### Strikethrough

Id: `strikethrough`. Result: `rendered`.

```markdown
~~deleted text~~
```

### Inline code

Id: `inline-code`. Result: `rendered`. Inline code is never highlighted.

```markdown
Call `client.finishLaunch()` at the end
```

### Line break inside a paragraph

Id: `line-break`. Result: `rendered`. A single new line is a line break.

```markdown
first line
second line
```

### Escaped markdown characters

Id: `escaping`. Result: `rendered`.

```markdown
\*not italic\* and \`not code\`
```

## Headings, lists, quotes and rules

### Headings

Id: `headings`. Result: `rendered`.

```markdown
# Heading 1

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6
```

### Bulleted list, nested

Id: `unordered-list`. Result: `rendered`.

```markdown
- item
- item
  - nested item
```

### Numbered list

Id: `ordered-list`. Result: `rendered`.

```markdown
1. first
2. second
3. third
```

### Task list

Id: `task-list`. Result: `rendered`. Shown as a bulleted list: the checkboxes are not shown.

```markdown
- [ ] open task
- [x] done task
```

### Quote, nested

Id: `blockquote`. Result: `rendered`.

```markdown
> quote
>
> > nested quote
```

### Horizontal rule

Id: `horizontal-rule`. Result: `rendered`.

```markdown
above

---

below
```

## Links, images and tables

### Link

Id: `link`. Result: `rendered`.

```markdown
[ReportPortal](https://reportportal.io)
```

### Bare URL

Id: `autolink`. Result: `rendered`.

```markdown
See https://github.com/reportportal/service-ui
```

### Image

Id: `image`. Result: `rendered`. Use the markdown syntax; an `<img>` tag is shown as text.

```markdown
![logo](https://reportportal.io/favicon.ico)
```

### Table with column alignment

Id: `table`. Result: `rendered`.

```markdown
| Left | Center | Right |
| :--- | :----: | ----: |
| a    |   b    |     c |
```

## Code blocks

### Fenced block with a language

Id: `code-language`. Result: `highlighted`. Any highlight.js language name or alias works: java, kotlin, python, js, ts, json, xml, html, yaml, sql, bash, csharp, go, gherkin, diff and others. The name is not case sensitive.

````markdown
```java
public class Foo {
    // comment
    String s = "text";
    int x = 42;
}
```
````

### Fenced block with a language: JSON

Id: `code-language-json`. Result: `highlighted`.

````markdown
```json
{ "status": "FAILED", "retries": [true, null] }
```
````

### Fenced block without a language

Id: `code-no-language`. Result: `plain`.

````markdown
```
plain block, no colours
```
````

### Error block

Id: `code-error`. Result: `plain`. The log view styles error blocks itself.

````markdown
```error
java.lang.IllegalStateException: boom
    at com.example.Foo.bar(Foo.java:10)
```
````

### Fenced block with an unknown language

Id: `code-unknown-language`. Result: `highlighted`. The language is detected automatically.

````markdown
```mylang
function x() { return 1; }
```
````

### Indented code block

Id: `code-indented`. Result: `plain`.

```markdown
    indented by four spaces
```

### HTML inside a code block

Id: `code-html-inside`. Result: `highlighted`. Code is always shown as text.

````markdown
```html
<img src="x" onerror="alert(1)" />
```
````

## HTML tags that are applied

Only these tags, and only without attributes.

### `<br>`

Id: `html-br`. Result: `rendered`.

```markdown
line one<br>line two
```

### `<details>` and `<summary>`

Id: `html-details`. Result: `rendered`.

```markdown
<details><summary>Show more</summary>

Hidden **markdown** text

</details>
```

### `<kbd>`

Id: `html-kbd`. Result: `rendered`.

```markdown
Press <kbd>Ctrl</kbd>+<kbd>C</kbd>
```

### `<sub>` and `<sup>`

Id: `html-sub-sup`. Result: `rendered`.

```markdown
H<sub>2</sub>O and x<sup>2</sup>
```

## HTML that is shown as text

Any other raw HTML, and the allowed tags with attributes. Use markdown instead.

### Inline style

Id: `html-span-style`. Result: `text`. Colour log messages with Project Settings > Log types instead.

```markdown
<span style="color:red">red text</span>
```

### `<style>` block

Id: `html-style-block`. Result: `text`.

```markdown
<style>body { filter: invert(1); }</style>
```

### `<img>` tag

Id: `html-img`. Result: `text`. Use ![alt](url).

```markdown
<img src="https://reportportal.io/favicon.ico">
```

### `<a>` tag

Id: `html-link`. Result: `text`. Use [text](url).

```markdown
<a href="https://reportportal.io">link</a>
```

### `<b>`, `<i>`, `<u>`, `<font>`

Id: `html-formatting-tags`. Result: `text`.

```markdown
<b>bold</b> <i>italic</i> <u>underline</u> <font color="red">font</font>
```

### HTML table

Id: `html-table`. Result: `text`. Use a markdown table.

```markdown
<table><tr><td>cell</td></tr></table>
```

### `<script>`

Id: `html-script`. Result: `text`.

```markdown
<script>alert(1)</script>
```

### Allowed tag with an attribute

Id: `html-allowed-tag-with-attribute`. Result: `text`.

```markdown
<details open><summary>title</summary>text</details>
```

## Test output with angle brackets

Tags in test output stay visible.

### Selenium message

Id: `output-selenium`. Result: `text`.

```markdown
Element <button class="btn">Save</button> is not clickable at point (10, 20)
```

### JUnit assertion

Id: `output-junit`. Result: `text`.

```markdown
expected: <true> but was: <false>
```

### Java constructor frame

Id: `output-java-frame`. Result: `text`.

```markdown
at com.example.Repo.<init>(Repo.java:31)
```

### XML in an assertion

Id: `output-xml`. Result: `text`.

```markdown
Expected <user id="1"><name>John</name></user> but got <user id="2"/>
```
