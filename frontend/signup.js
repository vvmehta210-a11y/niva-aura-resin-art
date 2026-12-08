console.log("signup.js loaded");
function checkPassword(){

    let password =
    document.getElementById("password").value;

    let message =
    document.getElementById("passwordMessage");

    const strongPassword =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if(password==""){

        message.innerHTML="";
        return;
    }

    if(strongPassword.test(password)){

        message.style.color="green";
        message.innerHTML="✅ Strong Password";

    }else{

        message.style.color="red";
        message.innerHTML=
        "❌ Password must contain:<br>" +
        "• Minimum 8 characters<br>" +
        "• Uppercase letter<br>" +
        "• Lowercase letter<br>" +
        "• Number<br>" +
        "• Special character";
    }

}

let timerInterval = null;
let timeLeft = 60;
let otpExpired = false;

async function sendOTP() {

    console.log("Send OTP button clicked");

    let email = document.getElementById("email").value.trim();

    if (email === "") {
        alert("Please enter your email.");
        return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        alert("Please enter a valid email address.");
        return;
    }

    const otpBtn = document.querySelector(".otp-btn");
    const statusEl = document.getElementById("otpStatus");
    const showStatus = (msg, isErr) => {
        if (statusEl) {
            statusEl.style.display = "block";
            statusEl.style.color = isErr ? "#DC2626" : "#15803D";
            statusEl.innerText = msg;
        }
    };
    const originalBtnText = otpBtn ? otpBtn.innerText : "";
    if (otpBtn) {
        otpBtn.disabled = true;
        otpBtn.innerText = "Sending OTP...";
    }
    if (statusEl) statusEl.style.display = "none";

    try {
        const response = await fetch("/send-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const errMsg = data.message || "Failed to send OTP.";
            showStatus(errMsg, true);
            alert(errMsg);
            return;
        }

        showStatus(data.message || "OTP Sent Successfully! Check your inbox.", false);
        alert(data.message || "OTP Sent Successfully");

        // Start countdown timer (60 seconds)
        clearInterval(timerInterval);
        timeLeft = 60;
        otpExpired = false;
        document.getElementById("otp").disabled = false;
        document.getElementById("signupBtn").disabled = false;
        
        const timerElement = document.getElementById("timer");
        timerElement.style.display = "block";
        timerElement.innerText = "OTP valid for: " + timeLeft + "s";
        timerElement.style.color = "#ff3366";

        timerInterval = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                otpExpired = true;
                timerElement.innerText = "OTP expired. Please click 'Send OTP' again.";
                document.getElementById("signupBtn").disabled = true;
                document.getElementById("otp").disabled = true;
            } else {
                timerElement.innerText = "OTP valid for: " + timeLeft + "s";
            }
        }, 1000);

    } catch (error) {

        console.error("Fetch Error:", error);
        showStatus("Cannot connect to backend server.", true);
        alert("Cannot connect to backend server.");

    } finally {
        if (otpBtn) {
            otpBtn.disabled = false;
            otpBtn.innerText = originalBtnText || "Send OTP 📩";
        }
    }
}
async function verifyOTP(){

    if (otpExpired) {
        alert("OTP has expired. Please send a new OTP.");
        return;
    }

    const name = document.getElementById("firstName").value.trim();
    const lastName = document.getElementById("lastName").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const otp = document.getElementById("otp").value.trim();

    if (!name || !lastName || !email || !password || !confirmPassword) {
        alert("Please fill all fields before creating your account.");
        return;
    }

    const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!strongPassword.test(password)) {
        alert("Password must contain:\n\nMinimum 8 characters\nUppercase Letter\nLowercase Letter\nNumber\nSpecial Character");
        return;
    }

    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    if (otp === "") {
        alert("Please enter OTP.");
        return;
    }

    try {
        const response = await fetch("/verify-otp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, otp })
        });

        const data = await response.json();

        if (response.ok && data.message === "OTP Verified Successfully") {
            clearInterval(timerInterval);
            document.getElementById("timer").innerText = "OTP Verified Successfully!";
            document.getElementById("timer").style.color = "green";
            await createAccount();
        } else {
            alert(data.message || "Wrong or expired OTP");
        }
    } catch (error) {
        alert("Cannot connect to server. Please try again.");
    }
}

async function createAccount(){

    let name =
    document.getElementById("firstName").value.trim();

    let lastName =
    document.getElementById("lastName").value.trim();

    let email =
    document.getElementById("email").value.trim();

    let password =
    document.getElementById("password").value;

    let confirmPassword =
    document.getElementById("confirmPassword").value;

    // Check empty fields

    if(
        name=="" ||
        lastName=="" ||
        email=="" ||
        password==""||
        confirmPassword==""
    ){
        alert("Please fill all fields.");
        return;
    }

    // Strong Password

    const strongPassword =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if(!strongPassword.test(password)){

        alert("Password must contain:\n\nMinimum 8 characters\nUppercase Letter\nLowercase Letter\nNumber\nSpecial Character");

        return;
    }

    // Confirm Password

    if(password!==confirmPassword){

        alert("Passwords do not match.");

        return;
    }

    const response =
    await fetch(
    "/signup",
    {

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body:JSON.stringify({

            name,
            lastName,
            email,
            password

        })

    });

    const data =
    await response.json();

    alert(data.message);

    if(data.message=="Account Created Successfully"){

        window.location.href="login.html";

    }

}