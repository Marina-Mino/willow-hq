# AI Office --- Project Brief & Development Instructions

**Project type:** 3D virtual office and multi-agent AI operations
platform\
**Initial milestone:** A polished, interactive 3D office prototype\
**Long-term goal:** A live visual workspace for managing, monitoring,
and coordinating multiple AI agents and services.

------------------------------------------------------------------------

## 1. Background and vision

I am building a personal AI ecosystem and want this project to become
its visual headquarters: an interactive 3D office where every AI agent
has a role, a workstation, a current assignment, and a visible
operational status.

I have already started experimenting with AI agents and AI-assisted
software development:

-   I installed and configured **Hermes** on an older test laptop.
-   My current Hermes setup includes four researcher agents, Discord
    integration, and an enhanced brain/memory feature.
-   I currently use free OpenRouter models with parts of that setup.
-   I have built two websites using AI-assisted or "vibe-coded"
    development:
    1.  A personal digital journal that I use every day.
    2.  A student productivity website.
-   I have access to a promotional **Google AI Pro** subscription for
    three months. I want to make good use of Google's AI tools for
    development and experimentation.

The AI Office should eventually connect this existing Hermes setup with
additional agents that may use different runtimes and model providers.
It must not be designed around Hermes alone or assume every employee
uses the same model.

### The future AI employees and businesses

The office will eventually represent agents working on several projects:

**A. Personal daily assistant** - Helps organize my day, tasks,
reminders, and projects. - Can summarize relevant activity and surface
things that need attention. - May connect to calendar, email, notes, and
other services when I explicitly configure and authorize those
integrations. - Shows its current task and availability in the office.

**B. Whop clipping / short-form content operation** - Researches content
opportunities and proposes ideas. - Finds suitable moments in source
footage that I am authorized to use. - Produces clip candidates,
transcripts, captions, titles, and descriptions. - Runs video-processing
workflows. - Checks drafts for quality and platform requirements. -
Prepares posts and schedules or publishes only through authorized
integrations and configured approval rules. - Tracks content workflow
status and, where available, performance results.

**C. Real estate marketing operation** - Organizes property details,
photos, and listing information that I am authorized to use. - Helps
research markets and prepare listing copy and promotional content. -
Prepares social media and real-estate listing drafts. - Organizes
inquiries and helps match stated buyer requirements to available
properties. - Supports lead follow-up workflows, with human review for
important communications, claims, negotiations, and transactions.

**D. Software development and research** - Researches technical subjects
and compares tools. - Helps plan and build websites, applications,
games, and internal systems. - Can assist with coding, testing,
documentation, and debugging. - May include specialist agents that
collaborate on a project.

These are future capabilities, not features that must all be implemented
in the first prototype.

------------------------------------------------------------------------

## 2. Core product concept

The AI Office has three distinct layers:

1.  **3D virtual office:** The visual world where I can explore
    departments, see employees at work, click desks and characters, and
    inspect what is happening.
2.  **Management interface:** The operational UI for viewing agents,
    assigning tasks, reviewing results, inspecting logs, and managing
    failures.
3.  **Backend and agent infrastructure:** The actual system that
    registers agents, dispatches tasks, receives events, stores records,
    and monitors health.

The 3D scene is a visualization of real application state. It must not
fake operational activity once connected to real agents.

**Important principle:** The office is not itself an AI agent. It is the
control and visualization environment for a collection of agents and
services.

### Future live-agent experience

After the 3D office has been created, we will connect real AI agents. I
want to be able to open the office and see what each employee is doing
in real time.

Examples: - A researcher is reading and analyzing sources. - A content
agent is preparing clip ideas. - A video-editing workflow is processing
a video. - A personal assistant is organizing tasks. - A real estate
marketing agent is preparing a property campaign. - A developer agent is
working on an application. - An employee is idle, waiting for input,
blocked, paused, disconnected, or in error.

The office should update from actual backend events and status
information. It should not claim to know a model's private internal
reasoning. Show observable activity, task stages, tool activity where
available, and truthful status descriptions.

**Design and architecture must anticipate this future integration from
the beginning.** Build the prototype with simulated data, but structure
the data models, components, and interfaces so simulated employees can
later be replaced by real registered agents without redesigning the
entire application.

------------------------------------------------------------------------

## 3. Visual direction and interaction

### Art direction

Create a **stylized low-poly 3D office** that feels:

-   Cozy
-   Cute
-   Clean
-   Colorful
-   Welcoming
-   Game-like
-   Modern but not overly corporate

Use coherent low-poly geometry, soft lighting, appealing colors,
readable silhouettes, and carefully arranged furniture. The environment
should feel like a polished indie management or life-simulation game.

Avoid: - Photorealistic corporate interiors. - A cold, sterile
enterprise dashboard as the entire experience. - Excessive visual
clutter. - Heavy effects that unnecessarily reduce performance. - Random
decorative objects that make workstations difficult to identify.

**Visual reference:**\
https://chatgpt.com/s/i_6b06aa70ecdc81919350612a0275c905

Use this link as a visual reference if it is accessible in the
development environment. If it is not accessible, ask me to provide an
image or screenshot. Do not pretend to have inspected it.

### Camera and navigation

I want both management and exploration experiences:

**Management mode** - A free camera that can rotate, pan, and zoom
around the office. - Click employees, desks, computers, and important
office objects. - Selecting an employee opens a profile or inspector
panel. - Selecting a workstation shows its assigned employee and current
task. - The user can quickly inspect the whole office and understand
what is happening.

**Exploration mode** - Control a player character and walk around the
office. - Move between departments and approach employees. - Interact
with characters and workstations. - Keep movement comfortable and
predictable.

**Mode switching** - Provide a clear switch between Management Mode and
Exploration Mode. - Management Mode prioritizes inspection and camera
control. - Exploration Mode prioritizes player movement and in-world
interaction. - Avoid conflicting camera and character controls.

### Initial office layout

Start with a small, coherent office that can be expanded later:

-   Reception or entrance area.
-   Management / control area.
-   Research department.
-   Development department.
-   Content department.
-   Marketing department.
-   A small meeting area.

Do not build a huge office in the first milestone. Begin with a compact,
polished environment and leave room for additional departments.

### Initial simulated employees

Use three initial employees:

1.  **Researcher 01** --- Research department --- Researching.
2.  **Developer 01** --- Development department --- Working.
3.  **Personal Assistant 01** --- Management department --- Idle.

Use clearly labeled simulated data. Do not imply that these are
connected to real Hermes or Gemini agents yet.

------------------------------------------------------------------------

## 4. Technology direction

Use a maintainable web stack:

### Frontend

-   React
-   TypeScript
-   Vite
-   Three.js
-   React Three Fiber
-   `@react-three/drei`
-   Tailwind CSS for surrounding interface elements

### Backend --- introduced in a later phase

-   Python
-   FastAPI
-   SQLite for an early local prototype if useful
-   PostgreSQL when persistent multi-agent data and deployment
    requirements justify it
-   WebSockets for real-time updates

### Agent integration --- introduced later

-   Hermes adapter for my existing Hermes setup.
-   Independent agent adapters for custom Python workers and other
    runtimes.
-   Model providers such as Gemini and OpenRouter, plus other providers
    supported by each runtime.
-   A provider-agnostic agent registry.

Do not add Redis, message brokers, microservices, containers, or cloud
infrastructure prematurely. Start with the simplest reliable
architecture and introduce additional infrastructure only when a
demonstrated requirement justifies it.

### Important distinction: agent, runtime, and model provider

Keep these concepts separate:

-   **Agent:** The employee/worker identity, role, capabilities, and
    assigned work.
-   **Runtime:** The system that executes the agent, such as Hermes or a
    custom Python worker.
-   **Model provider:** The AI model service used by that runtime or
    worker, such as Gemini or OpenRouter.

An employee may use Hermes with OpenRouter, Hermes with Gemini, or a
custom Python runtime with Gemini. The office must not assume one
provider equals one employee.

------------------------------------------------------------------------

## 5. Architecture requirements for future integration

The initial prototype can use mock data, but its structure must support
the following future architecture:

``` text
3D AI OFFICE FRONTEND
        |
        | HTTP API + WebSocket events
        v
CENTRAL BACKEND
        |
        +-- Agent Registry
        +-- Task Manager
        +-- Event Manager
        +-- Health Monitor
        +-- Authentication / Permissions
        +-- Persistent Storage
        |
        +-- Hermes Adapter
        |      +-- Existing Hermes researchers
        |      +-- Other Hermes agents or sessions
        |
        +-- Independent Agent Adapters
        |      +-- Python agents
        |      +-- Content workflows
        |      +-- Real estate workflows
        |
        +-- External Service Integrations
               +-- Gemini API
               +-- OpenRouter
               +-- Authorized publishing services
               +-- Other authorized services
```

The frontend must communicate with the backend, not directly with Hermes
or model-provider secrets.

### Agent registry

Each registered agent should have fields such as:

-   Stable agent ID.
-   Display name.
-   Description and role.
-   Department.
-   Runtime type.
-   Model provider and model identifier, when known and safe to display.
-   Capabilities.
-   Current status.
-   Current task ID, if any.
-   Last heartbeat time.
-   Connection state.
-   Workstation or scene assignment.

Use a flexible schema so agents can be added without hardcoding a new
frontend component for every employee.

### Task system

Tasks should be separate records from agents. One agent can complete
many tasks over time.

A task should support: - Task ID. - Title and description. - Assigned
agent. - Status. - Priority. - Created, started, and completed
timestamps. - Progress information when the runtime provides it. -
Result or output reference. - Error information when applicable.

### Standardized observable statuses

Use a shared status vocabulary, for example:

-   `idle`
-   `working`
-   `waiting`
-   `blocked`
-   `paused`
-   `error`
-   `offline`

Only show more detailed states such as `thinking`, `reading`, `editing`,
or `researching` when they are supported by observable runtime events or
task-stage updates. Do not invent activity.

### Events and real-time updates

The backend should eventually publish events such as:

-   `agent.registered`
-   `agent.status_changed`
-   `agent.heartbeat`
-   `task.created`
-   `task.assigned`
-   `task.started`
-   `task.progress`
-   `task.completed`
-   `task.failed`
-   `agent.disconnected`
-   `agent.reconnected`

The frontend consumes these events and updates the office, employee
profiles, activity feed, and animations.

### Monitoring and reliability

Eventually include: - Heartbeat monitoring. - Stale-agent detection. -
Connection status. - Task timeouts. - Error logs. - Retry policies. -
Manual pause and resume controls where supported. - Safe restart
controls where supported. - Global pause/stop controls for managed
workers. - Human approval for external publishing and consequential
actions.

The frontend must not be responsible for keeping workers alive. If the
3D interface closes, backend workers should not automatically stop
unless that behavior is explicitly configured.

### Security

-   Never expose API keys or provider credentials in frontend code.
-   Keep secrets in backend environment variables or a suitable secret
    manager.
-   Authenticate backend and adapter connections.
-   Use least-privilege permissions for each agent.
-   Keep Hermes management interfaces private during development.
-   Do not expose a powerful Hermes API server publicly without a
    deliberate security design.
-   Require explicit approval for external publishing and other
    consequential actions.
-   Treat agent output and external content as untrusted data.

------------------------------------------------------------------------

## 6. Development roadmap

Build in stages. Each phase must have a working deliverable and be
reviewed before moving to the next major phase. Estimates are planning
estimates, not fixed deadlines.

### Phase 0 --- Project planning and environment

**Estimated: 2--3 days**

Tasks: - Define requirements and initial scope. - Create the project
repository. - Set up the development environment. - Establish
architecture and folder structure. - Create initial documentation. -
Decide dependency versions and verify compatibility. - Add Git and a
basic development workflow.

**Deliverable:** A clean, documented development project.

### Phase 1 --- 3D Office Prototype

**Estimated: 1--2 weeks**

Tasks: - Create the React application. - Set up Three.js and React Three
Fiber. - Build the floor, walls, furniture, and desks. - Add simple
low-poly 3D characters. - Implement a free camera with rotation, pan,
and zoom. - Add Management Mode and Exploration Mode. - Implement
player-character movement in Exploration Mode. - Make characters, desks,
and computers clickable. - Add employee profiles and an activity
panel. - Use clearly labeled simulated employee data.

**Deliverable:** A playable-looking, interactive 3D office with three
simulated employees.

### Phase 2 --- Backend and Agent Registry

**Estimated: 1 week**

Tasks: - Build a FastAPI backend. - Define agent and task data models. -
Create agent registration and listing. - Create agent status
management. - Create task records and basic task assignment. - Add a
simple persistent database. - Connect the frontend to the backend. -
Replace frontend-only mock data with backend-served simulated records.

**Deliverable:** Agent records and tasks are served by the backend and
displayed in the office.

### Phase 3 --- Hermes Integration

**Estimated: 1 week**

Tasks: - Inspect the installed Hermes version and official interfaces. -
Identify safe, supported status and task integration methods. - Build a
dedicated Hermes adapter. - Register the existing Hermes runtime. -
Represent the four existing researchers accurately, distinguishing
agents, sessions, and workers according to the actual setup. - Retrieve
real status and task information where supported. - Implement controlled
task submission only after read-only integration works. - Handle
authentication, errors, and disconnections. - Keep the existing Hermes
configuration intact unless a necessary change is understood and
approved.

**Deliverable:** My existing Hermes setup is represented in the office
with truthful, supported status information.

### Phase 4 --- Agent Communication

**Estimated: 1--2 weeks**

Tasks: - Implement the event system. - Add WebSocket updates. - Create
task assignment and result reporting. - Implement heartbeats and
stale-agent detection. - Add task history and logs. - Add independent
Python agents using a documented adapter/protocol. - Test multiple
agents working concurrently. - Handle duplicate events, retries, and
failures safely.

**Deliverable:** Multiple real agents can communicate with the central
system and update the office in real time.

### Phase 5 --- Advanced Office Features

**Estimated: 1--2 weeks**

Tasks: - Drive character animations from real agent states. - Add
employee profiles and workstation details. - Add an office activity
feed. - Add system-health and connection dashboards. - Add error
notifications. - Add safe retry, pause, and restart controls where
supported. - Add task assignment through the office interface. - Improve
navigation, performance, accessibility, and visual polish.

**Deliverable:** An operational AI Office prototype.

### Phase 6 --- Cloud and Expansion

**Estimated: Ongoing**

Tasks: - Move persistent workers to suitable hosting when needed. -
Configure secure remote access. - Add more agent types and
departments. - Connect the Whop clipping/content-production workflows. -
Connect the personal daily assistant. - Add real estate marketing and
lead-management workflows. - Integrate authorized external services. -
Implement backup, recovery, monitoring, and cost controls.

**Deliverable:** An expandable AI workforce infrastructure.

------------------------------------------------------------------------

## 7. Suggested repository structure

Keep the project modular without prematurely splitting it into
microservices.

``` text
ai-office/
├── frontend/
│   └── src/
│       ├── components/
│       ├── office/
│       │   ├── scenes/
│       │   ├── characters/
│       │   ├── furniture/
│       │   └── departments/
│       ├── dashboard/
│       ├── agents/
│       ├── hooks/
│       └── services/
│
├── backend/
│   └── app/
│       ├── api/
│       ├── agents/
│       ├── tasks/
│       ├── events/
│       ├── monitoring/
│       ├── integrations/
│       │   ├── hermes/
│       │   └── external/
│       ├── database/
│       └── main.py
│
├── docs/
│   ├── project-brief.md
│   ├── architecture.md
│   ├── database.md
│   ├── agent-protocol.md
│   └── roadmap.md
│
├── .gitignore
└── README.md
```

Adjust the structure as the project develops, but keep clear boundaries
between the 3D scene, management UI, backend, and integration adapters.

------------------------------------------------------------------------

## 8. How I want the AI coding assistant to work

Act as a senior software engineer, 3D web developer, and patient
technical mentor.

I am learning while building. I have some Python basics and experience
building websites with AI assistance, but I want to understand the
engineering behind this project rather than blindly accept generated
code.

Follow these rules:

1.  **Work incrementally.** Do not generate the entire application in
    one prompt or one large implementation.
2.  **Explain before implementing.** Briefly explain the architecture,
    files, dependencies, and trade-offs for each milestone.
3.  **Ask before major scope changes.** Do not silently add complex
    infrastructure or change the agreed technology stack.
4.  **Keep it runnable.** After each meaningful implementation step, run
    the relevant checks and ensure the application still works.
5.  **Explain generated code.** Describe important components, state,
    data flow, rendering, and interactions in understandable terms.
6.  **Use maintainable patterns.** Prefer reusable components, typed
    interfaces, clear naming, and separation of concerns.
7.  **Protect future integration.** Use interfaces and data models that
    allow simulated employees to be replaced by real agents later.
8.  **Do not fake real integration.** Clearly label simulated data.
    Never claim an agent is connected or working unless the backend has
    verified it.
9.  **Avoid premature complexity.** Do not add a message broker,
    microservices, cloud deployment, or paid services before they are
    needed.
10. **Preserve working code.** Use Git commits or clear checkpoints
    before significant changes. Do not overwrite working features
    without explaining why.
11. **Be honest about limitations.** If a requested API, tool, model,
    asset, or integration is unavailable, explain that and suggest a
    realistic alternative.
12. **Ask for approval at phase boundaries.** Finish the current
    deliverable, summarize what works, list known issues, and wait for
    my approval before starting the next major phase.

### First response required

Before writing application code:

1.  Read this project brief fully.
2.  Summarize the product vision and distinguish the initial prototype
    from future AI integrations.
3.  Explain the proposed architecture and why the frontend must be
    decoupled from agent runtimes.
4.  Propose the Phase 0 setup steps and exact dependency choices.
5.  Identify any important questions or technical risks.
6.  Wait for my confirmation before making major changes.

### First implementation target

The first working milestone is a small, polished 3D office with: - Three
workstations. - Three low-poly employee characters. - A free camera with
rotation, pan, and zoom. - Management Mode. - Exploration Mode with a
controllable character. - Clickable employees and desks. - Employee
profile panels. - Simulated status and activity data.

Do not connect Hermes, Gemini APIs, OpenRouter, or external publishing
services during this first milestone.

The office must, however, be architected from the beginning so that we
can later register real AI agents, connect their runtimes, receive live
task events, and visualize their actual observable activity.

------------------------------------------------------------------------

## 9. Definition of success

The project is successful when I can:

1.  Open the 3D office and explore it.
2.  Switch between management and exploration modes.
3.  Click an employee or workstation and inspect its details.
4.  See live updates from the backend rather than hardcoded
    frontend-only records.
5.  Register my existing Hermes agents and independent agents.
6.  Assign tasks and receive real status and completion events.
7.  See agents' observable work status reflected in the 3D office.
8.  Detect disconnected or unhealthy agents.
9.  Add new employees and departments without redesigning the
    application.
10. Eventually manage my personal assistant, content operation, real
    estate workflows, and software-development agents from the same
    environment.

**Build the foundation carefully. The long-term vision is a real,
expandable AI company represented by a cozy, interactive 3D office.**
