1. The video calls Sequelize a "translator". What does it translate, and from what into what?

Sequelize acts as a translator between JavaScript code and a relational database. It translates JavaScript code talk to our database without having to write complicated SQL queries directly. It make database interaction easier. 

2. What does ORM stand for? What is the "object" and what is the "relational" part?

ORM stands for Object-Relational Mapping. - This help us to work with database tables as if they were js objects.

Object: Refers to objects in programming, such as JavaScript objects that contain data and properties.
Relational: Refers to relational databases, which store data in tables with rows and columns.

3. Write the SQL that Book.findAll() runs. Then write the SQL for Book.findByPk(3).

SELECT * FROM Books;

SELECT * FROM Books WHERE id = 3;

4. In new Sequelize(...) , what does each of these do: host , port , dialect , logging ?

- host: Specifies the server address where the database is running (e.g., localhost).
- port: Specifies the port number used to connect to the database (e.g., 5432 for PostgreSQL).
- dialect: Specific type of database, such as MySQL, PostgreSQL, SQLite, or MariaDB.
- logging: Controls whether SQL queries are printed to the console. 

Why? These options tell Sequelize where the database is located, how to connect to it, which database system to use, and whether to display the SQL queries being executed.

5. What does sequelize.sync() do? What would sequelize.sync({ force: true }) do, and why
should you never use it on a database with real data?

sequelize.sync() synchronizes the database tables with the models defined in Sequelize application. It creates tables that do not already exist, but leaves existing tables unchanged by default. 

sequelize.sync({ force: true }) drops existing tables and recreates them based on the models.

Why should you never use it on a database with real data? Because it deletes existing tables and their data, which could result in losing important user information or business records.

Reference: Sequelize Official Documentation — https://sequelize.org/docs/v7/terminology/

6. Name one situation where writing plain SQL is better than using an ORM.

when performing complex queries that require high performance. Plain SQL gives the developer more direct control over the query and allows them to optimize it for the database.

# why does the loan date belong in the loans table, and not in books or members ?

The loan date belongs in the loans table because it describes the borrowing event, not the book or the member. A book can be borrowed by different members at different times, so each loan needs its own dates.


# Week 11 – Catching Bugs in Production with Sentry

1. Question: Why must instrument.js be imported before everything else?

Sentry must be initialized before everything else because it needs to load early and instrument the application libraries.  If it is imported too late, some errors or monitoring information might be missed.

2. Question 2: Why do we keep the DSN in .env instead of in the code?

This makes the application more secure and allows different environments, such as development and production, to use different DSN values. It also prevents accidentally sharing configuration values when committing code to Git.

# screenshots
<img src="/images/senti-1.png" alt="Books API screenshot" width="600">

the file and line number where the error was thrown - index.ts:55:7
your Node.js version - v25.2.1
your operating system -  macOS
the environment -  production

3. Question: You didn't add any extra information to this error yourself. List everything Sentry recorded anyway.

### Question 2 – Sentry automatically recorded information

- Error message
- Error type
- File and line number
- Triggered using
- Node.js version
- Operating system
- Environment
- Timestamp
- Runtime and SDK information
- Event Infor

4. Question: What happened when the handler was above the routes, and why?

Im using @sentry/node v11, where expressIntegration() automatically captures Express errors. The older Sentry.setupExpressErrorHandler(app) approach is deprecated and isn't needed when using that integration.

Exercise 4: Catch the errors you already catch


# screenshots
<img src="/images/senti-2.png" alt="Books API screenshot" width="600">

5. Question : Why didn't the errors inside your try/catch reach setupExpressErrorHandler by themselves?

Because the try/catch blocks handle the errors themselves.

6. Several requests failed for the same reason. Did Sentry show them as separate issues, or group them? Why is that useful?

Sentry generally groups errors that have the same underlying cause into one issue.

It is usefull because keep organized , easy to identify cause and can fix one underlying problem. 

Exercise 5: Breadcrumbs and tags

# screenshots
<img src="/images/senti-3.png" alt="Books API screenshot" width="600">
<img src="/images/senti-4.png" alt="Books API screenshot" width="600">

7.  Explain the difference between a breadcrumb and a tag in your own words. Give one
example of when each one would help your team.

A breadcrumb records what happened before an error, like a trail of actions. A tag is a label attached to an error that helps organize and filter issues.

Exercise 6: One helper instead of copy-paste

8. What does each tool give you that the other doesn't?

Sentry helps you identify, group, and investigate errors, including when they happen and which part of the application caused them.

Exercise 7: Not every error belongs in Sentry

9. Why is it a problem if Sentry fills up with errors that aren't bugs? Think about what happens when you get 200 alert emails a day.

You can get overwhelmed with alerts and start ignoring them. Important errors that indicate real bugs may get lost among all the noise, making them harder to notice and fix.

10. Name one other kind of error that shouldn't go to Sentry, and one that always should.

(not)invalid email address  and unexpected database connection failure


Exercise 8: Development or production?

# screenshots
<img src="/images/senti-5.png" alt="Books API screenshot" width="600">

11. Why would a team want to see development and production errors separately?

Development errors come from testing and building the application, while production errors affect real users. By separating them helps the team focus on problems effectively. 

12. What could go wrong if /debug-sentry were left open in production?

Anyone could visit the endpoint and deliberately trigger errors, filling Sentry with unnecessary alerts. This could be waste the time, and make monitoring less reliable.

Exercise 9: Be the detective

which line broke - 702
what the error message means - TypeError: Cannot read properties of null (reading 'toJSON')
which ID caused it -  Fetch item 999999

Also call the route with /items/abc . What happens? - 500Internal Server Error

13. Question: Write a short incident report in ANSWERS.md 

1. What happened
A user requested an item using the `/items/:id` route. When they entered an invalid ID, such as `/items/abc`, the application returned a 500 Internal Server Error instead of a 400 Bad Request.

2. How Sentry helped
captured the error and provided information about the failed request. The issue helped identify that Zod was throwing a `ZodError` when the ID was not a valid positive integer. 

3. The fix
I added an `instanceof ZodError` check inside the catch block. Invalid IDs now return status 400, while unexpected errors are reported to Sentry and return status 500. I also kept a check for missing items so that they return 404.

4. Prevention
I could have detected this bug sooner by testing various inputs, such as valid, missing, and invalid IDs. Consistent use of Zod validation and error handling across routes would have been beneficial. Implementing automated tests would ensure that each case returns the correct HTTP status code.


## Week 11 – Code Quality with SonarQube

* Exercise 1: SonarQube in Docker

1. Question- What does docker ps show you? Which columns tell you that SonarQube is running, and on which port?

0b4fe69bbca5   sonarqube        "/opt/sonarqube/dock…"   18 minutes ago   Up 18 minutes   0.0.0.0:9000->9000/tcp          my-sonarqube
5cfd45837a9c   dpage/pgadmin4   "/entrypoint.sh"         4 hours ago      Up 4 hours      443/tcp, 0.0.0.0:8080->80/tcp   my_database12
8380fabc5801   postgres         "docker-entrypoint.s…"   4 hours ago      Up 4 hours      0.0.0.0:5433->5432/tcp          my_database11

first one identifies the container as my-sonarqube and The PORTS column shows that port 9000

2. Question 2: Why run SonarQube in Docker instead of installing it directly on your computer?

Running SonarQube in Docker makes installation and configuration easier because Docker manages the application and its dependencies in an isolated container.

* Exercise 2: Your first scan

# screenshots
<img src="/images/sona-1.png" alt="Books API screenshot" width="600">

3. Question: Did your project pass or fail the quality gate? How many issues did SonarQube find?

Passed. 26 issues 

* Exercise 3: Read before you fix

* Issue 1

Rule name: Web:InputWithoutLabelCheck

File: public/index.html

Line: 177-181

What is wrong - The search input field does not have an associated label.

What would compliant code look like? - for attribute of the <label> and connecting it to the input field using Id 

Do I agree? Why? - YES. Adding a proper label helps and increase understand. 

* Issue 2 

Rule name: javascript

File: public/script.js

Line: 371

What is wrong - The function loadBooks(currentPage) appears to return a Promise, but the code does not wait for it to finish or handle a possible rejection.

What would compliant code look like? - 
one way it shows;

async function sendMetrics(payload) {
  await fetch('/metrics', { method: 'POST', body: payload });
}

Do I agree? Why? - Yes, I agree because asynchronous operations can fail.

* Issue 3 


Rule name: typescript

File: index.ts

Line: 48-56

What is wrong - Express can disclose information about the technology used by the application through HTTP response headers.

What would compliant code look like? - 
I can use this;

let express = require('express');

let example = express();
example.disable("x-powered-by");

Do I agree? Why? - Yes, It is a simple security improvement that reduces unnecessary information disclosure.

4. Question: Depending on the version, SonarQube groups issues either by the quality they affect (Security, Reliability, Maintainability) or by type (Vulnerability, Bug, Code Smell). Explain each of the three groups your SonarQube uses, with an example.


My SonarQube uses the categories Security, Reliability and Maintainability.

Security: Security issues are problems that could make an application vulnerable to attacks or unauthorized access. 

Reliability: Reliability issues are problems in the code that could cause errors or make the application behave incorrectly. 

Maintainability: Maintainability issues are problems that make code difficult to understand, modify or maintain. 


5. Question: SonarQube, your tests and Sentry all help you find problems. What does each one find that the others can't?

SonarQube finds potential problems in the source code, automated tests check whether the application works correctly, and Sentry detects errors that occur while the application is running. They find different types of problems.

* Exercise 4: Get the token out of your code

6. Question: Your package.json goes to GitHub. What could someone do with your SonarQube token if they found it there? What about a database password or a Sentry DSN?

If someone found my SonarQube token on GitHub, they could potentially use it to authenticate with my SonarQube server and submit unauthorized code analyses, depending on the token's permissions.

If someone found my database password, they could potentially connect to my database and read, modify or delete data, depending on the database user's permissions.

In the context of security, exposure of a SonarQube token on GitHub could allow unauthorized code analyses depending on its permissions. 

A database password could enable access to read, modify, or delete data, contingent on user permissions. 

Sentry DSN, intended for client-side use, could permit the submission of false events to a Sentry project but typically does not grant administrative access.


7. Question: Why is it better to put settings like the project key in long command?
sonar-project.properties than in a

Utilizing a properties file for settings such as the project key enhances clarity and maintainability of the scanner command, centralizes configuration, and minimizes errors. It allows for consistent reuse during SonarQube scans and can be safely committed to GitHub since it contains non-sensitive project information.

* Exercise 5: Scan only your own code

8. Look at the Code tab in SonarQube. Which folders and files were scanned?

I have already added sonar.exclusions=node_modules/**,coverage/**,.git/** to the sonar-project.properties when im doing exercise 4. So right now I can see;

models
Public
src 
db.ts
eslint.config
index.ts
instrument.ts
sequeilze.ts

9. Question: What changed in the numbers, and why? Why is it a problem when a tool reports issues in code you didn't write?

Usually when after adding exclusions and configuring, the number of lines of code should change. The number of issues also changed.

The numbers changed because SonarQube now focuses on my own application code instead of analysing unnecessary files. 



* Exercise 6: Fix, test, repeat

Rule- File - What I changed- Tests still green? 

Promises must be awaited, end with a call to .catch, end with a call to .then with a  - rejection handler or be explicitly marked as ignored with the `void` operator.

script.js

used async and await 

Yes

I have done three isuues all three were same. 

10. Question 1: Why run your tests after every fix, even when the change looks small?

It help to check that the application still behaves correctly after each modification.

11. Question 2: Choose one of your fixes. Is the code easier to read now? Explain why or why not.

Yes using async/await makes the asynchronous operation look more like normal code.

* Exercise 8: Make the quality gate fail, then pass

# screenshots - Failed
<img src="/images/sona-2.png" alt="Books API screenshot" width="600">

# screenshots - Passed
<img src="/images/sona-3.png" alt="Books API screenshot" width="600">

12. Question 1: Why does the Quality Gate focus on new code instead of all the code in the project?

Because developers can make sure that new changes meet quality standards without having to fix every existing problem immediately.

13. Question 2: In a team, what could you use a failing Quality Gate for?

It can be used to prevent bad code from being merged into the main branch.


* Exercise 9: Security review and your final report

## Security Review

SonarQube reported no Security Hotspots to review in the latest analysis. Therefore, there were no hotspots to mark as Safe or fix.

No hotspot could be marked as Accept or False Positive because no security hotspots were detected.


## 1. Quality Report

| Metric | First scan | Final scan |
|---|---|---|
| Quality gate | Failed | Passed |
| Lines of code | Not recorded | 1750 |
| Issues | 26 | 23 |
| Security hotspots to review | No | No |
| Coverage | 0.0% | 0.0% |


The first scan's lines of code were not recorded. The final scan reported 1,750 lines of code.


## 2. What changed the most, and what caused it?

The number of issues and security warnings changed after I reviewed and fixed problematic code. I removed hard-coded credentials, improved the code and added unit tests. This helped improve the overall code quality and security.

## 3. Which fix are you proudest of, and why?

I am proudest of removing hard-coded passwords and API keys from the source code. To have more secure because sensitive information is no longer directly exposed in the code.

## 4. What's left, and would you fix it next, or leave it? Why?

Some existing issues may still remain in the project. I would prioritize fixing serious security vulnerabilities and bugs first. Minor issues with little impact could be do later. 

14. Question: You marked an issue as Accept or False positive. What could go wrong if a team does that too often?

Real problems might be ignored and bugs could remain in the code. It can also make the team take code quality less seriously because the warnings are ignored. 



15. Question: Over the last weeks you used tests, Zod, Sentry and SonarQube. If you could only keep two of them on a real project, which would you choose, and why?

I would choose tests and Sentry. Tests help find bugs while Sentry helps detect and investigate errors.

## Week 12 – Building Your First AI Agent with n8n

# Exercise 1: Agent or automation?


| # | Answer | Why |
|---|--------|-----|
| 1 | Automation | It runs on a fixed schedule. |
| 2 | Agent | it decides the steps from the conversation so  bot doesn't know in advance  |
| 3 | Automation | The steps are always the same, and the AI only does one fixed step without deciding what happens next. |
| 4 | Automation | new issue always leads to the same single action |
| 5 | Agent | It combines several tools and makes a decision |
| 6 | Automation | Every form submission is handled in exactly the same way |

1. Question: Scenario 3 uses AI but is still not an agent. Explain why, using the video's example of the Reddit summary.

The AI functions as a fixed pipeline, akin to a function processing text into a summary without making choices about tools, order, or steps.  "Fetch posts → LLM summarises → send,"demonstrating an AI-powered workflow rather than an autonomous agent.

2. Question: The video says: "Build the simplest thing that works." Why is an automation often a better choice than an agent? Think about cost, speed, and how easy it is to test.

Cost: an automation makes no LLM calls, or exactly one, per run. An agent may make several calls and re-read memory and tool descriptions each time.

Speed: fixed steps run straight through. An agent stops to “think” before each step.

Testing: An automation consistently produces the same output for the same input, making testing simple, similar to Express routes. In contrast, an agent's response may vary each time, complicating testing and debugging.

# Exercise 2: Brain and memory

1. Question: What happened when the context window was 1, and when there was no memory? Explain what the context window length means.

When the context window is set to 1, the agent initially retains all information shared in three messages but forgets the first fact when prompted to respond simply with "OK." Removing memory entirely leads the agent to be unaware of the user's name, treating each message as an independent conversation. The context window controls how many previous exchanges are included in each request to the model, with the memory node effectively reintroducing previous messages to provide context. In a length of 1, only the last exchange is retained; with no memory, no previous messages are included.

2. Question: Why not just set the context window to 1000? Think about what the model has to read on every message, and what that costs.


The conversation history is sent to the model with every new message, complicating responses, especially with larger windows like 1000 messages. This practice incurs costs due to token charges, slows down processing, and can exceed the model's maximum context size. A concise history improves efficiency, reduces costs, and often yields better answers.



# screenshots - Memory 
<img src="/images/agent-1.png" alt="Books API screenshot" width="600">

# Exercise 3: Your first tool

# screenshots - Memory 
<img src="/images/agent-2.png" alt="Books API screenshot" width="600">


1. Question: Which questions made the agent use the weather tool, and which didn't? Nobody told the agent when to use the tool. How did it decide?

The agent utilized the weather tool for questions requiring current weather information, such as "Should I bring an umbrella today?" and "Do I need a jacket if I go out tonight?" However, for straightforward calculations like "What is 12 times 7?", the agent independently provided the answer. The AI Agent made decisions on tool usage based on the content and context of each question.

2. Question: This is the difference between an agent and the automation from Exercise 1. Explain it using what you saw in the logs.

In Exercise 1, automation adhered to a predefined sequence of programmed actions. Conversely, in Exercise 3, the AI Agent demonstrated the ability to make decisions on tool usage based on user requests, utilizing the weather tool for relevant queries while omitting it for mathematical ones. This illustrates the distinction between AI Agents, which can adapt to needs, and traditional automation, which relies strictly on preset instructions.

3. Question: Read the recap about MCP again. In this exercise, the weather tool only works inside n8n. What would change if OpenWeatherMap offered an MCP server instead? Name one advantage.

OpenWeatherMap providing an MCP server would allow various AI applications to connect via a standard protocol, facilitating reuse of the weather tool across different platforms without the need for individual integrations.

# Exercise 4: Build your own tool with an HTTP request

4. Question: Explain API, HTTP request and function in your own words. Use the vending machine from the video, and one example from your own Express API.

In my Express API, for example, GET /items is an endpoint that retrieves a list of items from the server.  When I send a GET request to /items using postman, I am making an HTTP request to the API.

5. Question: What happened to your agent's answer when you changed the tool's description to something vague, like tool ? Try it, then change it back.

Changing the tool description to a vague term like "tool" reduced the AI Agent's reliability in selecting the correct tool, leading to instances where it failed to recommend the air quality tool when asked about exercising outdoors. A clear description improved the agent's understanding and accuracy in its use.

# Exercise 5: Write a real prompt


# Personal Training Coach

**Role:** personal training coach.

**Task:** Help me to decide whether to exercise outdoors or indoors based on the weather and air quality.

**Input:** You receive questions about physical activities and exercises.
**Tools:**
- Use **Get weather** to check current weather conditions.
- Use **Get air quality** to check pollution levels.
- Use both tools when the user asks whether it is a good idea to exercise outside.

**Constraints:**
- Give practical and safe recommendations.
- If conditions are poor, suggest exercising indoors.
- Keep the advice simple and easy to understand.

**Output:** Give a clear recommendation, explain the main reasons, and suggest suitable clothing or an alternative activity when useful.

1. Question: Compare the answers from the bad prompt and the structured prompt. Give two concrete differences.

The bad prompt gave more general answers and did no clearly explaintions.  The structured prompt gave more specific exercise recommendations and used tools effectively.

2. Question: Which of the six parts made the biggest difference for your agent, and why?

Because it clarified when the agent should use the weather and air quality tools to make better recommendations, the Tools section had the biggest impact.

3. Question: Your prompt is always read by the agent, on every message. A skill is only read when a task needs it. Imagine your agent could do ten different jobs, each with a long set of rules. Why would skills
be better than one huge prompt?

Because the agent only reads the instructions required for a specific task, so skills are better.

# Exercise 6: Break it on purpose


| What I broke | Which node failed | Error message | What the message told me |
|---|---|---|---|
| Invaild OpenWeatherMap API key | Get weather | `401 Unauthorized` |  Invalid API key. Please see https://openweathermap.org/faq#error401 for more info. |
| city in a wrong format | Get weather | `City not found` | city not found |
| Make a typo | Get air quality | `404 Not Found` | The API URL was incorrect. |


1. Question: One of your errors may not have stopped the workflow. Instead, the agent just gave a strange or wrong answer. Why is that kind of error more dangerous than a red error message?

Because the workflow may continue to provide an incorrect answer without indicating an obvious error. I might believe the wrong information without realising it.

2. Question: You learned to read error reports in the Sentry week. What is similar about finding errors in n8n, and what is different?

Both help me find errors. In n8n, I inspect workflow executions and failed nodes. In Sentry, I inspect reported application errors, stack traces, and events.

# Week 13 – A React Frontend for Your Library API

1. Question: Your project now has two package.json What would go wrong if you installed React in the API's files: one for the API and one for the client. Why?
package.json ?

One is for the API (backend) and one is for the client (frontend). Installing React in the API would add unnecessary dependencies because React is only needed for the frontend.



2. Question: What does Vite do for you while you run npm run dev ? Try changing a text in App.tsx and saving. What happens in the browser?

Vite starts a development server and automatically updates the browser

## Exercise 2: Fetch the books and fix CORS

# screenshots - cross error
<img src="/images/front1.png" alt="Books API screenshot" width="600">

# screenshots - 
<img src="/images/font2.png" alt="Books API screenshot" width="600">


1. Question: In your own words: what is CORS, and why did the browser block the request? Why did the same request work fine in Postman?

CORS stands for Cross-Origin Resource Sharing. It is a security mechanism used by web browsers to control which websites are allowed to access resources from another origin.

The browser blocked the request because my frontend runs on http://localhost:5174 and my API runs on http://localhost:3000. These are different origins because they use different ports. The API had not explicitly allowed requests from the frontend.

The request worked in Postman because Postman does not enforce the browser's CORS security policy. CORS is a restriction enforced by browsers, not by Postman.


2. Question: Why do we write origin: "http://localhost:5173" instead of allowing every origin? What would you have to change when the frontend is put online?

It is the address of our frontend during development. This allows only that origin to access the API through the browser.

Allowing every origin could create unnecessary security risks because websites that we do not trust could also make requests to our API.

## Exercise 3: Show the books on the page

1. Question: Why does React need a key index, especially once you can delete books?
on every item in a list? Why is book.id a better key than the

Keys help React understand which items have been added, removed or changed when the component updates. The book's ID is better than the index because every book has a unique and stable ID

2. Question: Explain in your own words what useState and useEffect do in this component. What would happen if you removed the empty array [] from useEffect ?

useState is used to store and manage data in a React component. In this component, I use it to store the books and authors received from the API. 

useEffect is used to run code after a component renders. I use it to fetch the books and authors from the API when the component first loads.

If I removed the empty dependency array from useEffect, the effect would run after every render. The empty array makes the effect run only when the component first mounts (with the exception of React StrictMode's extra development check).

## Exercise 4: Add a book with POST

# screenshots 
<img src="/images/font3.png" alt="Books API screenshot" width="600">

1. Question: What does event.preventDefault() do? Remove it and test. What happens, and why?
it stops the browser from performing the default action when a form is submitted.

If I remove it, the browser performs its normal form submission behavior, which reloads the page. This interrupts the normal React submission flow and can cause the form data to be lost.



2. Question: Why does the dropdown use the author's wrong if the user typed the author_id by hand? id as value and not the name? What could go

The dropdown uses the author's ID because the database uses that ID to identify and connect a book to its author. The author ID is unique, while names are not necessarily unique.

If the user typed the author ID manually, they could enter an ID that does not exist in the database or accidentally select the wrong author. 

3. Question: Your book rules now live in two places: src/schemas.ts in the API and
client/src/schemas.ts in the client. What could go wrong when someone changes one and forgets the other? Can you think of a way to keep them in one place?

If someone changes the validation rules in the API but forgets to update the client schema, the frontend and backend could validate the same information differently. One solution would be to move the shared validation schema into a separate shared package or folder that both the frontend and backend import.


## Exercise 5: Delete a book with DELETE

1. Question: Explain what books.filter((book) => book.id !== id) does, step by step. Why do we make a new array instead of removing the book from the old one?

The filter() method creates a new array from the books array by excluding the book with the matching ID intended for deletion. This method adheres to React's principle of immutability, allowing for accurate change detection and updates within components.


2. Question: What happened when you deleted a book with a loan, and why? What should the user see on the page in that case?

A book linked to a loan cannot be deleted due to a foreign key constraint in the database, which would leave the loan referencing a non-existent book. Users should receive an error message indicating this issue, and the book should remain visible in the list as the deletion attempt was unsuccessful.

## Exercise 6: Edit a book with PUT

1. Question: What's the difference between PUT and PATCH ? What happens with PUT if the client forgets to send genre ? And with PATCH ?

PUT - replaces the resource and expects all required fields. - returns 400 Bad Request because genre is required. 
PATCH- updates only the fields included in the request.- The update can succeed.

2. Question: Why does the edit form fit where PATCH would fit better?

The edit form contains all the book's fields, so it sends the complete updated book. That matches PUT's purpose.


# Week 15 Playwright

1. Question: Write down the URL of the products endpoint and three fields that every product has.


https://api.practicesoftwaretesting.com/products

Three product fields:

* id
* name
* description

2. Question 2: The website and the API show the same products. Why?

The website gets its product data from the API. Both use the same backend and database, so the products displayed on the website come from the API.

3. Question: Run npx playwright show-report . What do you see? How can this report help you when
a test fails?

# screenshots - show-report
<img src="/images/show-report.png" alt="Books API screenshot" width="600">

The Playwright HTML report presents all executed tests, indicating which passed or failed, alongside the duration of each test. In the case of a failure, the report aids in debugging by displaying the error message, expected result, and actual result.

4. Question: Which status code did you get for the product that does not exist? Is this the code you
expected? Why?

Status code: 404

HTTP 404 means that the requested resource could not be found. In this case, the product with the ID "does-not-exist" does not exist.

5. Question: Why is it important to test the wrong password and the missing token too, not only the
happy path?

Ensuring API security is crucial for protecting customer information. Negative tests, such as checking incorrect passwords and the absence of tokens, are essential to confirm that unauthorized users cannot access protected data and that the authentication process functions correctly.

6. Question: Why does an API split a long list into pages?

An API segments long lists into pages, enhancing performance by reducing data transmission per request. This approach accelerates the API, lessens server load, and conserves bandwidth, while also facilitating user navigation through extensive product listings.

