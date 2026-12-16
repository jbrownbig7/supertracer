# Your First Render Deploy — Run your web app in minutes.

> For the complete documentation index, see [llms.txt](https://render.com/llms.txt).

Welcome! Let's get up and running on Render.

*This tutorial uses free Render resources. No payment is required.* All you need is a repository connected to a supported Git provider with the web app you want to deploy.

> *Want to deploy an example app using a particular language or framework?*
>
> Check out our [quickstarts](<https://render.com/docs.md#quickstarts>).

## 1. Sign up

Signing up is fast and free:

## 2. Connect your Git provider

You can deploy to Render from a supported Git provider.

1. Open your [Account Settings](https://dashboard.render.com/u/settings#account-security) page and scroll down to the *Account Security* section:

    [image: Connecting your Git provider]

2. Under *Git Deployment Credentials*, click *Add credential* and authorize Render with your provider.

## 3. Choose a service type

To deploy on Render, you create a *service* that pulls, builds, and runs your code.

For this tutorial, you'll create a *Web Service* or a *Static Site*:

| Service type | Description | Common frameworks |
| --- | --- | --- |
| *Web Service* | Choose this if your web app runs any server-side code. The app also needs to listen for HTTP requests on a port. Full-stack web apps, API servers, and mobile backends are all web services. | Express, Next.js, Fastify, Django, FastAPI, Flask, Rails, Phoenix |
| *Static Site* | Choose this if your web app consists entirely of static content (mostly HTML/CSS/JS). Blogs, portfolios, and documentation sets are often (but not _always_) static sites. | Astro, Hugo, Docusaurus, Next.js [static exports](https://nextjs.org/docs/pages/building-your-application/deploying/static-exports) |

You can deploy either of these service types for free on Render.

> *Free web services "spin down" after 15 minutes of inactivity.*
>
> They spin back up when they next receive an incoming HTTP request or new WebSocket connection. Learn more about [free instance limitations](<https://render.com/docs/free.md>).

## 4. Deploy your code

You can deploy using the Render Dashboard, the Render CLI, or a coding agent like Codex or Claude Code.

Select the tab for your preferred deployment method:

**Tab: Dashboard**

#### 1. Connect your repo

1. In the [Render Dashboard](https://dashboard.render.com), click *+ New* in the top-right corner and select *Web Service* or *Static Site*:

    [image: The "New" dropdown in the Render dashboard]

    The service creation form appears, showing a list of all the repos you have access to:

   [image: List of available repos to use for a new service]

   If you haven't connected your Git provider yet, you can do so from this form.

2. Select the repo that contains your web app and click *Connect*.

   The rest of the creation form appears.

#### 2. Configure deployment

Complete the service creation form to define how Render will build and run your app.

Click the tab for your service type to view important field details:

**Subtab: Web Service**

##### Web service fields

------

##### Branch

Your service only deploys commits on the Git branch you specify, such as `main`.

Render can automatically redeploy your app whenever you push changes to this branch.

##### Root Directory

Deploying from a monorepo? Specify the subdirectory that represents your application root. Your build and start commands will run from this directory.

##### Language

If your app's programming language isn't listed in this dropdown, you can still deploy using the `Docker` runtime if you build your app from a `Dockerfile`.

##### Build Command

This is the command that Render will use to build your app from source and install dependencies.

Common examples include:

**Subtab: Node.js**

```bash
npm install
```

You can also use `bun` or `yarn`.

**Subtab: Python**

```bash
pip install -r requirements.txt
```

You can also use `uv` or `poetry`. To use `uv`, your project must include a `uv.lock` file.

**Subtab: Ruby**

```bash
bundle install
```

This usually resembles the command you run locally to install dependencies and perform any necessary compilation.

##### Start Command

This is the command that Render will use to start your app.

Common examples include:

**Subtab: Node.js**

```bash
npm start
```

You can also use `bun` or `yarn`.

**Subtab: Python**

```bash
gunicorn your_application.wsgi
```

**Subtab: Ruby**

```bash
./bin/rails server
```

For some frameworks, this might differ from the command you run locally to start your app. For example, a Flask app might use `flask run` locally but `gunicorn` for production.

##### Compute

This determines your service's CPU and RAM, along with its cost.

Choose the *Free* compute plan to deploy for free:

[image: Selecting the Free compute plan]

##### Environment Variables

These will be available to your service at both build time and runtime.

If you forget any, you can always add them later and redeploy.

------

**Subtab: Static Site**

##### Static site fields

------

##### Branch

Your site only deploys commits on the branch you specify, such as `main`. Render can automatically redeploy whenever you push changes to this branch.

##### Root Directory

Deploying from a monorepo? Specify the subdirectory that represents your application root. Your build command will run from this directory.

##### Build Command

This is the command that Render will use to install dependencies and then build your site's static assets.

Common examples include:

**Subtab: Next.js / Astro / Vue.js**

```bash
npm install && npm run build
```

For Next.js, make sure you've set [`output: 'export'`](https://nextjs.org/docs/pages/building-your-application/deploying/static-exports#configuration) in your `next.config.js` file.

**Subtab: Jekyll**

```bash
bundle install && bundle exec jekyll build
```

##### Publish Directory

This is the directory containing your site's static assets, which are usually generated by your build command.

Common examples include:

- `build` (Create React App, Vue.js, etc.)
- `out` (Next.js static export)
- `_site` (Jekyll)

##### Environment Variables

These will be available to your service at build time.

Additionally, some static site generators substitute environment variable values into your generated static assets. For example:

- Create React App performs environment variable substitution for variables prefixed with `REACT_APP_`.
- Next.js does the same for variables prefixed with `NEXT_PUBLIC_`.

If you forget any, you can always add them later and redeploy.

------

When you're done, click *Deploy* at the bottom of the form.

That's it! Render creates your service and kicks off your first deploy.

**Tab: CLI**

#### 1. Install the CLI

Use any of the following methods to install the Render CLI or upgrade to the latest version:

**Subtab: Homebrew**

##### Homebrew installation

Run the following commands:

```shell
brew update
brew install render
```

**Subtab: WinGet**

##### WinGet installation

Run the following command:

```shell
winget install render.cli
```

**Subtab: curl**

##### Installing with `curl`

Run the following command:

```shell
curl -fsSL https://raw.githubusercontent.com/render-oss/cli/refs/heads/main/bin/install.sh | sh
```

**Subtab: Direct download**

##### Direct download

1. Open the CLI's [GitHub releases page](https://github.com/render-oss/cli/releases/).
2. Download the executable that corresponds to your system's architecture.

If you use an architecture besides those provided, you can build from source instead.

**Subtab: Build from source**

##### Building from source

> We recommend building from source only if no other installation method works for your system.

1. [Install the Go programming language](https://golang.org/doc/install) if you haven't already.

2. Clone and build the CLI project with the following commands:

   ```shell
   git clone git@github.com:render-oss/cli.git
   cd cli
   go build -o render
   ```

After installation completes, open a new terminal tab and run `render` with no arguments to confirm.

#### 2. Log in

Run the following command to authenticate:

```shell
render login
```

Your browser opens a confirmation page. Click *Authorize CLI*, then return to your terminal and select your workspace when prompted.

For details, see the [CLI setup guide](<https://render.com/docs/cli.md#setup>).

#### 3. Create a service

Use `render services create` to create and deploy a new service via the Render CLI. For example, the following command deploys a Node.js web service:

```shell
render services create \
  --name express-hello-world-example \
  --type web_service \
  --repo https://github.com/render-examples/express-hello-world \
  --runtime node \
  --build-command "npm install" \
  --start-command "npm start" \
  --plan free
```

Select the tab for your service type to learn which CLI options to supply:

**Subtab: Web Service**

| Option | Description |
| --- | --- |
| `--name` | A name for your service (appears in the Dashboard and your `onrender.com` URL). |
| `--type` | Set to `web_service`. |
| `--repo` | The Git repository URL for your app. For private repos, first connect your Git provider account. |
| `--runtime` | Your app's runtime environment (`node`, `python`, `ruby`, `go`, or `elixir`). You can also use `docker` to build your app from a `Dockerfile`. |
| `--build-command` | This is the command that Render will use to build your app from source and install dependencies. Common examples include `npm install`, `pip install -r requirements.txt`, and `bundle install`. This command resembles the command you run locally to install dependencies and perform any necessary compilation. |
| `--start-command` | This is the command that Render will use to start your app. Common examples include `npm start` and `bundle exec puma`. For some frameworks, this might differ from the command you run locally. For example, a Flask app might use `flask run` locally but `gunicorn` for production. |
| `--env-var` | Environment variables are available to your service at both build time and runtime. Repeat the flag for multiple variables. If you forget any, you can always add them later and redeploy. |
| `--plan` | Determines your service's CPU and RAM, along with its cost. Provide `free` to deploy this service for free. |

For the full list of options, see the [`services create` reference](<https://render.com/docs/cli-reference.md#services-create>).

**Subtab: Static Site**

------

##### `--name`

A name for your site (appears in the Dashboard and your `onrender.com` URL).

##### `--type`

Set to `static_site`.

##### `--repo`

The Git repository URL for your site. For private repos, first connect your Git provider account.

##### `--build-command`

This is the command that Render will use to install dependencies and build your site's static assets.

Common examples include `npm install && npm run build` and `bundle install && bundle exec jekyll build`.

This command resembles the command you run locally to install dependencies and build your site.

##### `--publish-directory`

The directory containing your built static assets, usually generated by your build command.

Common examples include:

- `build` (Create React App, Vue.js, etc.)
- `out` (Next.js static export)
- `_site` (Jekyll)

##### `--env-var`

Environment variables are available to your site at build time. Some static site generators substitute them into your generated assets, for example:

- Variables prefixed with `REACT_APP_` (Create React App)
- Variables prefixed with `NEXT_PUBLIC_` (Next.js)

Repeat the flag for multiple variables. If you forget any, you can always add them later and redeploy.

##### `--auto-deploy`

By default, Render automatically redeploys your site whenever you push to your linked branch. Set to `false` to disable automatic redeploys.

------

For the full list of options, see the [`services create` reference](<https://render.com/docs/cli-reference.md#services-create>).

That's it! After running `render services create`, Render creates your service and returns its ID. You'll use this ID to monitor your deploy in the next step.

**Tab: Coding Agent**

You can deploy to Render directly from coding agents like Codex and Claude Code using Render's official [agent skills](<https://render.com/docs/llm-support.md>).

#### 1. Install the Render CLI

The Render CLI makes it quick to install skills in your coding agent.

Use any of the following methods to install the Render CLI or upgrade to the latest version:

**Subtab: Homebrew**

##### Homebrew installation

Run the following commands:

```shell
brew update
brew install render
```

**Subtab: WinGet**

##### WinGet installation

Run the following command:

```shell
winget install render.cli
```

**Subtab: curl**

##### Installing with `curl`

Run the following command:

```shell
curl -fsSL https://raw.githubusercontent.com/render-oss/cli/refs/heads/main/bin/install.sh | sh
```

**Subtab: Direct download**

##### Direct download

1. Open the CLI's [GitHub releases page](https://github.com/render-oss/cli/releases/).
2. Download the executable that corresponds to your system's architecture.

If you use an architecture besides those provided, you can build from source instead.

**Subtab: Build from source**

##### Building from source

> We recommend building from source only if no other installation method works for your system.

1. [Install the Go programming language](https://golang.org/doc/install) if you haven't already.

2. Clone and build the CLI project with the following commands:

   ```shell
   git clone git@github.com:render-oss/cli.git
   cd cli
   go build -o render
   ```

After installation completes, open a new terminal tab and run `render` with no arguments to confirm.

#### 2. Install the render-deploy skill

Run the following command to install skills to deploy and debug your service:

```shell
render skills install --tool claude --skill render-deploy --skill render-debug
```

Replace `claude` with any of `codex`, `cursor`, or `opencode` as needed.

Select a scope when prompted, then restart your coding agent to load the new skills.

#### Deploy with a prompt

> *Deploying a private repo?*
>
> First connect your Git provider account in the [Render Dashboard](https://dashboard.render.com).

Open your coding agent and prompt it to deploy your app. For example, the following prompt deploys a Python web service:

> Deploy a web service named "my-service" from https://github.com/render-examples/flask-hello-world on Render using the free plan.

Your coding agent analyzes your repository, determines the appropriate build configuration, and deploys your service on Render.

You can include additional details in your prompt, such as environment variables or a specific branch to deploy. If you forget anything, you can always update your service later with another prompt.

## 5. Monitor your deploy

**Tab: Dashboard**

In the [Render Dashboard](https://dashboard.render.com), open your new service's *Deploys* page to see a log explorer showing your deploy's progress:

[image: Logs for a service deploy]

Follow along as the deploy proceeds through your build and start commands.

- *If the deploy completes successfully,* the deploy's status updates to *Live* and you'll see log lines like these:

  ```bash
  # Web service
  ==> Deploying...
  ==> Running 'npm start' # (or your start command)
  ==> Your service is live 🎉

  # Static site
  ==> Uploading build...
  ==> Your site is live 🎉
  ```

- *If the deploy fails,* the deploy's status updates to *Failed*. Review the log feed to help identify the issue.
  - Also see [Troubleshooting Your Deploy](<https://render.com/docs/troubleshooting-deploys.md>) for common solutions.
  - After you identify the issue, push a new commit to your linked branch. Render will automatically start a new deploy.

**Tab: CLI**

Stream your deploy's logs in real time with `render logs`:

```shell
render logs --resources srv-abc123 --tail
```

Follow along as the deploy proceeds through your build and start commands.

- *If the deploy completes successfully,* you'll see log lines like these:

  ```bash
  # Web service
  ==> Deploying...
  ==> Running 'npm start' # (or your start command)
  ==> Your service is live 🎉

  # Static site
  ==> Uploading build...
  ==> Your site is live 🎉
  ```

- *If the deploy fails,* review the log output to help identify the issue.
  - Also see [Troubleshooting Your Deploy](<https://render.com/docs/troubleshooting-deploys.md>) for common solutions.
  - After you identify the issue, push a new commit to your linked branch. Render will automatically start a new deploy.

**Tab: Coding Agent**

Prompt your coding agent to check on your deploy. For example:

> Show me the deploy status and logs for my-service

Your coding agent retrieves the deploy status and logs.

- *If the deploy completes successfully,* your coding agent reports the service as live and returns the URL to open it in your browser.

- *If the deploy fails,* ask your coding agent to help diagnose the issue:

> Why did the deploy for my-service fail?

  Also see [Troubleshooting Your Deploy](<https://render.com/docs/troubleshooting-deploys.md>) for common solutions. After fixing the issue, prompt your coding agent to redeploy, or push a new commit to your linked branch to trigger a redeploy automatically.

## 6. Open your app

After your app deploys successfully, you're ready to view it live.

Every Render web service and static site receives a unique `onrender.com` URL. You can find this URL on your service's page in the [Render Dashboard](https://dashboard.render.com):

[image: A service's onrender.com URL]

Click the URL to open it in your browser. Your service will serve the content for its root path.

*Congratulations!* You've deployed your first app on Render 🎉

## Next steps

### Connect a datastore

Render provides fully managed Postgres and Key Value instances for your data needs. Both provide a Free compute plan to help you get started.

> *Free Render Postgres databases expire 30 days after creation.*
>
> You can upgrade to a paid instance at any time to keep your data. Learn more about [free instance limitations](<https://render.com/docs/free.md>).

Learn how to create datastores and connect them to your app:

- [Render Postgres databases](<https://render.com/docs/postgresql-creating-connecting.md#create-your-database>)
- [Render Key Value instances](<https://render.com/docs/key-value.md#create-your-key-value-instance>)

Paid services can also attach a [disk](<https://render.com/docs/disks.md>) for persistence of local filesystem data (by default, local filesystem changes are [lost with each deploy](<https://render.com/docs/deploys.md#ephemeral-filesystem>)).

### Install the Render CLI

The Render CLI helps you manage your Render services right from your terminal. Trigger deploys, view logs, initiate psql sessions, and more.

[video]

[Get started with the Render CLI](<https://render.com/docs/cli.md>).

### Add a custom domain

Each Render web service and static site receives its own `onrender.com` URL. You can also add your own custom domains to these service types. [Learn how](<https://render.com/docs/custom-domains.md>).

### Learn about operational controls

Deploying your app is just the beginning. Check out a few of the ways you can manage and monitor your running services on Render:

- [Scaling your instance count](<https://render.com/docs/scaling.md>)
- [Analyzing service metrics](<https://render.com/docs/service-metrics.md>)
- [Rolling back a deploy](<https://render.com/docs/rollbacks.md>)
- [Enabling maintenance mode](<https://render.com/docs/maintenance-mode.md>)

Note that some of these capabilities require running your service on a paid compute plan.

### Explore other service types

In addition to supporting web services and static sites, Render offers a variety of other service types to support any use case:

| Service type | Description |
| --- | --- |
| [*Private services*](<https://render.com/docs/private-services.md>) | Run servers that aren't reachable from the public internet. |
| [*Background Workers*](<https://render.com/docs/background-workers.md>) | Offload long-running and computationally expensive tasks from your web servers. |
| [*Cron Jobs*](<https://render.com/docs/cronjobs.md>) | Run periodic tasks on a schedule you define. |
| [*Workflows*](<https://render.com/docs/workflows.md>) | Define collections of composable, long-running tasks that execute across distributed compute. |

Note that free instances are not available for these service types.

Use this flowchart to identify the right service type for your use case:

```mermaid
flowchart TB
    incomingRequests["Will your code receive incoming traffic?"];
    reachableExternal["Will any of that traffic come from the public internet?"];
    static["Does your code perform any server-side logic?"];
    runContinuously["Are you running simple tasks on a schedule?"];
    workerOrWorkflow["Do you want Render to handle job queuing and provisioning?"];
    staticSite["Create a<br/><b><u>Static site</u></b>"];
    webService["Create a<br/><b><u>Web service</u></b>"];
    backgroundWorker["Create a<br/><b><u>Background<br/>worker</u></b>"];
    cronjob["Create a<br/><b><u>Cron job</u></b>"];
    privateService["Create a<br/><b><u>Private service</u></b>"];
    workflow["Create a<br/><b><u>Workflow</u></b>"];
    incomingRequests -->|"<b>Yes!</b>"|reachableExternal;
    incomingRequests -->|"<b>No, it'll run in<br/>the background.</b>"|runContinuously;
    reachableExternal -->|"<b>Yes!</b>"|static;
    reachableExternal -->|"<b>No, only private<br/>network traffic.</b>"|privateService;
    static -->|"<b>Yes!</b>"|webService;
    static -->|"<b>No, I'm only serving<br/>static assets<br/>(HTML, CSS, JS, etc.)</b>"|staticSite;
    runContinuously -->|"<b>Yes!</b>"|cronjob;
    runContinuously -->|"<b>No, I'm running<br/>on-demand workloads.</b>"|workerOrWorkflow;
    workerOrWorkflow -->|"<b>Yes!</b>"|workflow;
    workerOrWorkflow -->|"<b>No, I'll use a framework<br/>like Celery or Sidekiq.</b>"|backgroundWorker;
    class staticSite,webService,backgroundWorker,cronjob,privateService,workflow success;
    class incomingRequests secondary;
    click privateService href "https://render.com/docs/private-services";
    click staticSite href "https://render.com/docs/static-sites";
    click webService href "https://render.com/docs/web-services";
    click cronjob href "https://render.com/docs/cronjobs";
    click backgroundWorker href "https://render.com/docs/background-workers";
    click workflow href "https://render.com/docs/workflows";
```

---

##### Appendix: Glossary definitions

###### Git provider

Render integrates with:

- GitHub
- GitLab
- Bitbucket
- Cursor Origin (beta)

Related article: https://render.com/docs/git-provider.md

###### environment variable

Config values you can apply to a service to customize its behavior at build and runtime, such as `NODE_VERSION` or `OPENAI_API_KEY`.

Render sets some environment variables for your service by [default](<https://render.com/docs/environment-variables.md>).

Related article: https://render.com/docs/configure-environment-variables.md

###### service type

When you deploy code on Render, you select a *service type* based on the capabilities you need.

For example, you create a *web service* to host a dynamic web app at a public URL.

Related article: https://render.com/docs/service-types.md
