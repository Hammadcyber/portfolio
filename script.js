document.addEventListener("DOMContentLoaded", function () {
    const projects = [
        {
            title: "Smart Library Management System",
            description: "A library management system project built with Python, FastAPI, and SQLite.",
            image: "images/smart-library.svg",
            technologies: ["Python", "FastAPI", "SQLite"]
        },
        {
            title: "HamStore Watch Website",
            description: "A watch website project built with HTML, CSS, JavaScript, and Three.js.",
            image: "images/hamstore-watch.svg",
            technologies: ["HTML", "CSS", "JavaScript", "Three.js"]
        },
        {
            title: "University Shuttle App",
            description: "An Android app project built with Java and Firebase. Currently in development.",
            image: "images/university-shuttle.svg",
            technologies: ["Java", "Android", "Firebase"],
            status: "In development"
        }
    ];

    const projectsContainer = document.getElementById("projectsList");
    const contactEmail = "hammadbaloxh4@gmail.com";

    function safeExternalUrl(value) {
        if (!value) {
            return null;
        }

        try {
            const url = new URL(value);
            return url.protocol === "https:" || url.protocol === "http:"
                ? url.href
                : null;
        } catch (error) {
            return null;
        }
    }

    function createProjectLink(label, url, className) {
        const safeUrl = safeExternalUrl(url);
        if (!safeUrl) {
            return null;
        }

        const link = document.createElement("a");
        link.className = className;
        link.href = safeUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = label;
        return link;
    }

    function renderProject(project, index) {
        const card = document.createElement("article");
        card.className = "project-card";

        const image = document.createElement("img");
        image.className = "project-image";
        image.src = project.image;
        image.alt = project.title + " project illustration";
        image.loading = "lazy";
        image.decoding = "async";
        card.appendChild(image);

        const body = document.createElement("div");
        body.className = "project-body";

        const projectNumber = document.createElement("p");
        projectNumber.className = "project-number";
        projectNumber.textContent = "PROJECT 0" + (index + 1);
        body.appendChild(projectNumber);

        const heading = document.createElement("h3");
        heading.textContent = project.title;
        body.appendChild(heading);

        if (project.status) {
            const status = document.createElement("span");
            status.className = "project-status";
            status.textContent = project.status;
            body.appendChild(status);
        }

        const description = document.createElement("p");
        description.textContent = project.description;
        body.appendChild(description);

        const technologyList = document.createElement("ul");
        technologyList.className = "project-tech-list";
        technologyList.setAttribute("aria-label", "Technologies used");
        project.technologies.forEach(function (technology) {
            const item = document.createElement("li");
            item.textContent = technology;
            technologyList.appendChild(item);
        });
        body.appendChild(technologyList);

        const links = document.createElement("div");
        links.className = "project-links";
        const githubLink = createProjectLink("GitHub", project.githubUrl, "project-link");
        const liveLink = createProjectLink("Live demo", project.liveUrl, "project-link project-link-primary");

        if (githubLink) {
            links.appendChild(githubLink);
        }
        if (liveLink) {
            links.appendChild(liveLink);
        }

        if (!githubLink && !liveLink) {
            const inquiryLink = document.createElement("a");
            inquiryLink.className = "project-link";
            inquiryLink.href = "mailto:" + contactEmail
                + "?subject=" + encodeURIComponent("Question about " + project.title);
            inquiryLink.textContent = "Ask about this project";
            links.appendChild(inquiryLink);
        }

        body.appendChild(links);
        card.appendChild(body);
        return card;
    }

    projects.forEach(function (project, index) {
        projectsContainer.appendChild(renderProject(project, index));
    });

    const menuToggle = document.getElementById("menuToggle");
    const navigation = document.getElementById("primaryNavigation");

    function closeNavigation() {
        navigation.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
    }

    menuToggle.addEventListener("click", function () {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
        navigation.classList.toggle("is-open", !isOpen);
        menuToggle.setAttribute("aria-expanded", String(!isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Open navigation menu" : "Close navigation menu"
        );
    });

    navigation.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            closeNavigation();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeNavigation();
        }
    });

    const profilePhoto = document.getElementById("profilePhoto");
    profilePhoto.addEventListener("error", function () {
        profilePhoto.onerror = null;
        profilePhoto.src = "images/hammad.svg";
    });

    const contactForm = document.getElementById("contactForm");
    const contactStatus = document.getElementById("contactStatus");
    const contactSubmit = document.getElementById("contactSubmit");
    contactSubmit.addEventListener("click", function () {
        if (!contactForm.reportValidity()) {
            return;
        }

        const formData = new FormData(contactForm);
        const name = String(formData.get("name") || "").trim();
        const senderEmail = String(formData.get("email") || "").trim();
        const subject = String(formData.get("subject") || "").trim();
        const message = String(formData.get("message") || "").trim();
        const emailSubject = subject || "Portfolio message";
        const emailBody = [
            "Name: " + name,
            "Email: " + senderEmail,
            "",
            message
        ].join("\n");
        const mailto = "mailto:" + contactEmail
            + "?subject=" + encodeURIComponent(emailSubject)
            + "&body=" + encodeURIComponent(emailBody);

        contactStatus.className = "contact-status";
        contactStatus.textContent = "Opening your email app. Review and send the message there.";
        window.location.href = mailto;
    });

    const year = document.getElementById("copyrightYear");
    if (year) {
        year.textContent = String(new Date().getFullYear());
    }
});
