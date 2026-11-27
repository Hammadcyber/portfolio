document.addEventListener("DOMContentLoaded", function () {
    const client = window.supabaseClient;
    const adminEmail = (window.supabaseAdminEmail || "").toLowerCase();
    const bucket = "portfolio-media";
    const maxImageBytes = 5 * 1024 * 1024;
    const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const loginPanel = document.getElementById("loginPanel");
    const dashboard = document.getElementById("dashboard");
    const loginMessage = document.getElementById("loginMessage");
    const dashboardMessage = document.getElementById("dashboardMessage");
    const profileForm = document.getElementById("profileForm");
    const projectForm = document.getElementById("projectForm");
    const projectsContainer = document.getElementById("adminProjects");
    const messagesContainer = document.getElementById("adminMessages");
    let activeProfile = null;
    let editingProject = null;
    let removeProfileImage = false;

    function setMessage(element, message, type) {
        element.textContent = message || "";
        element.className = "status" + (type ? " " + type : "");
    }

    function showDashboard(user) {
        loginPanel.hidden = true;
        dashboard.hidden = false;
        document.getElementById("adminEmail").textContent = user.email || "";
        loadDashboard().catch(function (error) {
            console.error("Unable to load admin data:", error);
            setMessage(dashboardMessage, "Unable to load dashboard data. " + error.message, "error");
        });
    }

    function showLogin() {
        loginPanel.hidden = false;
        dashboard.hidden = true;
    }

    function checkAllowedAdmin(user) {
        return user && user.email && user.email.toLowerCase() === adminEmail;
    }

    function parseOptionalUrl(value, label) {
        const trimmed = value.trim();
        if (!trimmed) {
            return null;
        }
        let parsed;
        try {
            parsed = new URL(trimmed);
        } catch (error) {
            throw new Error(label + " must be a valid URL.");
        }
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            throw new Error(label + " must start with http:// or https://.");
        }
        return parsed.href;
    }

    function validateImage(file) {
        if (!file) {
            return;
        }
        if (allowedImageTypes.indexOf(file.type) === -1) {
            throw new Error("Choose a JPEG, PNG, WebP, or GIF image.");
        }
        if (file.size > maxImageBytes) {
            throw new Error("Images must be 5 MB or smaller.");
        }
    }

    function fileExtension(file) {
        const extensions = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "image/gif": "gif"
        };
        return extensions[file.type];
    }

    async function uploadImage(file, folder) {
        validateImage(file);
        const path = folder + "/" + crypto.randomUUID() + "." + fileExtension(file);
        const uploadResult = await client.storage
            .from(bucket)
            .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadResult.error) {
            throw uploadResult.error;
        }
        const publicUrl = client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
        return { path: path, url: publicUrl };
    }

    async function removeStoredImage(path) {
        if (!path) {
            return true;
        }
        const result = await client.storage.from(bucket).remove([path]);
        if (result.error) {
            console.error("Unable to remove old portfolio image:", result.error);
            return false;
        }
        return true;
    }

    async function loadProfile() {
        const result = await client
            .from("portfolio_profile")
            .select("id,name,bio,profile_image_url,profile_image_path,social_links")
            .eq("id", 1)
            .maybeSingle();
        if (result.error) {
            throw result.error;
        }
        activeProfile = result.data;
        const profile = activeProfile || {};
        const socials = profile.social_links || {};
        document.getElementById("profileNameInput").value = profile.name || "";
        document.getElementById("profileBioInput").value = profile.bio || "";
        document.getElementById("githubInput").value = socials.github || "";
        document.getElementById("linkedinInput").value = socials.linkedin || "";
        document.getElementById("websiteInput").value = socials.website || "";
    }

    function renderProject(project) {
        const row = document.createElement("article");
        row.className = "admin-project";
        const details = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = project.title;
        const description = document.createElement("p");
        description.textContent = project.description;
        details.append(title, description);

        const actions = document.createElement("div");
        actions.className = "project-actions";
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "button secondary";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", function () {
            beginProjectEdit(project);
        });
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button danger-outline";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", function () {
            deleteProject(project, deleteButton);
        });
        actions.append(editButton, deleteButton);
        row.append(details, actions);
        return row;
    }

    async function loadProjects() {
        const result = await client
            .from("projects")
            .select("id,title,description,live_url,github_url,image_url,image_path,created_at")
            .order("created_at", { ascending: false });
        if (result.error) {
            throw result.error;
        }
        projectsContainer.replaceChildren();
        if (!result.data.length) {
            const empty = document.createElement("p");
            empty.textContent = "No projects yet.";
            projectsContainer.appendChild(empty);
            return;
        }
        result.data.forEach(function (project) {
            projectsContainer.appendChild(renderProject(project));
        });
    }

    function renderContactMessage(message) {
        const item = document.createElement("article");
        item.className = "admin-message";

        const header = document.createElement("div");
        header.className = "admin-message-header";

        const subject = document.createElement("h3");
        subject.textContent = message.subject;
        const date = document.createElement("time");
        date.dateTime = message.created_at;
        date.textContent = new Date(message.created_at).toLocaleString();
        header.append(subject, date);

        const sender = document.createElement("p");
        sender.className = "admin-message-sender";
        sender.textContent = message.name + " - " + message.email;

        const body = document.createElement("p");
        body.className = "admin-message-body";
        body.textContent = message.message;

        const reply = document.createElement("a");
        reply.className = "button secondary";
        reply.href = "mailto:" + message.email;
        reply.textContent = "Reply by email";

        item.append(header, sender, body, reply);
        return item;
    }

    async function loadContactMessages() {
        const result = await client
            .from("contact_messages")
            .select("id,name,email,subject,message,created_at")
            .order("created_at", { ascending: false });
        if (result.error) {
            throw result.error;
        }

        messagesContainer.replaceChildren();
        if (!result.data.length) {
            const empty = document.createElement("p");
            empty.textContent = "No contact messages yet.";
            messagesContainer.appendChild(empty);
            return;
        }
        result.data.forEach(function (message) {
            messagesContainer.appendChild(renderContactMessage(message));
        });
    }

    async function loadDashboard() {
        setMessage(dashboardMessage, "");
        await Promise.all([loadProfile(), loadProjects(), loadContactMessages()]);
    }

    function beginProjectEdit(project) {
        editingProject = project;
        document.getElementById("projectFormTitle").textContent = "Edit project";
        document.getElementById("projectTitle").value = project.title;
        document.getElementById("projectDescription").value = project.description;
        document.getElementById("projectLiveUrl").value = project.live_url || "";
        document.getElementById("projectGithubUrl").value = project.github_url || "";
        document.getElementById("projectImageInput").value = "";
        document.getElementById("projectImagePreview").hidden = true;
        document.getElementById("saveProjectButton").textContent = "Save changes";
        document.getElementById("cancelProjectEdit").hidden = false;
        document.getElementById("projectFormTitle").scrollIntoView({ behavior: "smooth", block: "center" });
    }

    function resetProjectForm() {
        editingProject = null;
        projectForm.reset();
        document.getElementById("projectImagePreview").hidden = true;
        document.getElementById("projectFormTitle").textContent = "Add a project";
        document.getElementById("saveProjectButton").textContent = "Add project";
        document.getElementById("cancelProjectEdit").hidden = true;
    }

    async function deleteProject(project, button) {
        if (!window.confirm('Delete "' + project.title + '"?')) {
            return;
        }
        button.disabled = true;
        setMessage(dashboardMessage, "Deleting project...");
        try {
            const result = await client.from("projects").delete().eq("id", project.id);
            if (result.error) {
                throw result.error;
            }
            const imageRemoved = await removeStoredImage(project.image_path);
            await loadProjects();
            setMessage(
                dashboardMessage,
                imageRemoved ? "Project deleted." : "Project deleted, but its image could not be removed from Storage.",
                imageRemoved ? "" : "warning"
            );
        } catch (error) {
            button.disabled = false;
            console.error("Unable to delete project:", error);
            setMessage(dashboardMessage, "Could not delete project: " + error.message, "error");
        }
    }

    if (!client) {
        setMessage(loginMessage, "Supabase did not load. Check the Supabase scripts and configuration.", "error");
        return;
    }

    if (!adminEmail || adminEmail === "you@example.com") {
        setMessage(loginMessage, "Set SUPABASE_ADMIN_EMAIL in supabase.js and use the same email in the SQL policies.", "error");
        return;
    }

    document.getElementById("loginForm").addEventListener("submit", async function (event) {
        event.preventDefault();
        setMessage(loginMessage, "Signing in...");
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const result = await client.auth.signInWithPassword({ email: email, password: password });
        if (result.error) {
            setMessage(loginMessage, "Sign-in failed: " + result.error.message, "error");
            return;
        }
        if (!checkAllowedAdmin(result.data.user)) {
            await client.auth.signOut();
            setMessage(loginMessage, "This account is not authorized to use the admin dashboard.", "error");
            return;
        }
        setMessage(loginMessage, "");
        showDashboard(result.data.user);
    });

    document.getElementById("logoutButton").addEventListener("click", async function () {
        const result = await client.auth.signOut();
        if (result.error) {
            setMessage(dashboardMessage, "Sign-out failed: " + result.error.message, "error");
            return;
        }
        showLogin();
        setMessage(loginMessage, "You have signed out.");
    });

    document.getElementById("removeProfileImage").addEventListener("click", function () {
        removeProfileImage = true;
        document.getElementById("profileImageInput").value = "";
        document.getElementById("profileImagePreview").hidden = true;
        setMessage(dashboardMessage, "Picture removal is pending. Save the profile to apply it.");
    });

    function setupImagePreview(inputId, previewId) {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(previewId);
        input.addEventListener("change", function () {
            const file = input.files[0];
            if (!file) {
                preview.hidden = true;
                preview.removeAttribute("src");
                return;
            }
            try {
                validateImage(file);
            } catch (error) {
                preview.hidden = true;
                setMessage(dashboardMessage, error.message, "error");
                input.value = "";
                return;
            }
            preview.src = URL.createObjectURL(file);
            preview.hidden = false;
        });
    }

    setupImagePreview("profileImageInput", "profileImagePreview");
    setupImagePreview("projectImageInput", "projectImagePreview");

    profileForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const submitButton = profileForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        let newImage = null;
        try {
            const name = document.getElementById("profileNameInput").value.trim();
            const bio = document.getElementById("profileBioInput").value.trim();
            if (!name || !bio) {
                throw new Error("Name and bio cannot be blank.");
            }
            const imageFile = document.getElementById("profileImageInput").files[0];
            validateImage(imageFile);
            const socialLinks = {
                github: parseOptionalUrl(document.getElementById("githubInput").value, "GitHub URL"),
                linkedin: parseOptionalUrl(document.getElementById("linkedinInput").value, "LinkedIn URL"),
                website: parseOptionalUrl(document.getElementById("websiteInput").value, "Other social / website URL")
            };
            const profile = {
                id: 1,
                name: name,
                bio: bio,
                profile_image_url: activeProfile ? activeProfile.profile_image_url : null,
                profile_image_path: activeProfile ? activeProfile.profile_image_path : null,
                social_links: socialLinks,
                updated_at: new Date().toISOString()
            };

            if (imageFile) {
                newImage = await uploadImage(imageFile, "profiles");
                profile.profile_image_url = newImage.url;
                profile.profile_image_path = newImage.path;
            } else if (removeProfileImage) {
                profile.profile_image_url = null;
                profile.profile_image_path = null;
            }

            const result = await client.from("portfolio_profile").upsert(profile, { onConflict: "id" });
            if (result.error) {
                if (newImage) {
                    await removeStoredImage(newImage.path);
                }
                throw result.error;
            }

            const previousPath = activeProfile && activeProfile.profile_image_path;
            activeProfile = profile;
            removeProfileImage = false;
            document.getElementById("profileImageInput").value = "";
            const cleaned = (imageFile || profile.profile_image_path === null)
                ? await removeStoredImage(previousPath)
                : true;
            setMessage(
                dashboardMessage,
                cleaned ? "Profile saved." : "Profile saved, but the old profile picture could not be removed from Storage.",
                cleaned ? "" : "warning"
            );
        } catch (error) {
            console.error("Unable to save profile:", error);
            setMessage(dashboardMessage, "Could not save profile: " + error.message, "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    projectForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const submitButton = document.getElementById("saveProjectButton");
        submitButton.disabled = true;
        let newImage = null;
        try {
            const imageFile = document.getElementById("projectImageInput").files[0];
            validateImage(imageFile);
            const title = document.getElementById("projectTitle").value.trim();
            const description = document.getElementById("projectDescription").value.trim();
            if (!title || !description) {
                throw new Error("Project title and description cannot be blank.");
            }
            const payload = {
                title: title,
                description: description,
                live_url: parseOptionalUrl(document.getElementById("projectLiveUrl").value, "Live URL"),
                github_url: parseOptionalUrl(document.getElementById("projectGithubUrl").value, "GitHub URL"),
                updated_at: new Date().toISOString()
            };

            if (imageFile) {
                newImage = await uploadImage(imageFile, "projects");
                payload.image_url = newImage.url;
                payload.image_path = newImage.path;
            } else if (editingProject) {
                payload.image_url = editingProject.image_url;
                payload.image_path = editingProject.image_path;
            } else {
                payload.image_url = null;
                payload.image_path = null;
            }

            const isEditing = Boolean(editingProject);
            const result = editingProject
                ? await client.from("projects").update(payload).eq("id", editingProject.id)
                : await client.from("projects").insert(payload);
            if (result.error) {
                if (newImage) {
                    await removeStoredImage(newImage.path);
                }
                throw result.error;
            }

            const oldImagePath = editingProject && editingProject.image_path;
            const imageRemoved = newImage ? await removeStoredImage(oldImagePath) : true;
            resetProjectForm();
            await loadProjects();
            setMessage(
                dashboardMessage,
                imageRemoved
                    ? (isEditing ? "Project updated." : "Project added.")
                    : "Project saved, but the previous image could not be removed from Storage.",
                imageRemoved ? "" : "warning"
            );
        } catch (error) {
            console.error("Unable to save project:", error);
            setMessage(dashboardMessage, "Could not save project: " + error.message, "error");
        } finally {
            submitButton.disabled = false;
        }
    });

    document.getElementById("cancelProjectEdit").addEventListener("click", resetProjectForm);

    client.auth.getSession().then(async function (result) {
        if (result.error) {
            setMessage(loginMessage, "Unable to check sign-in status: " + result.error.message, "error");
            return;
        }
        const user = result.data.session && result.data.session.user;
        if (user && checkAllowedAdmin(user)) {
            showDashboard(user);
        } else {
            if (user) {
                await client.auth.signOut();
                setMessage(loginMessage, "This account is not authorized to use the admin dashboard.", "error");
            }
            showLogin();
        }
    }).catch(function (error) {
        console.error("Unable to check sign-in status:", error);
        setMessage(loginMessage, "Unable to check sign-in status: " + error.message, "error");
    });

    client.auth.onAuthStateChange(function (event) {
        if (event === "SIGNED_OUT") {
            showLogin();
        }
    });
});
