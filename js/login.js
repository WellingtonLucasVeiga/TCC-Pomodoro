const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    try {
        const res = await fetch("http://localhost:3000/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (res.ok) {
            // Salva o token JWT no localStorage
            localStorage.setItem("token", data.token);
            // Redireciona para a página principal (index.html)
            window.location.href = "index.html";
        } else {
            loginError.textContent = data.message || "Erro ao fazer login";
        }
    } catch (err) {
        console.error(err);
        loginError.textContent = "Erro ao conectar com o servidor";
    }
});
