
function Hero() {
    const handleClick = () => {
        document.getElementById("quick-access")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    return (
        <section className="hero">
            <img
                src="/images/vlg.jpeg"
                className="hero-image"
                alt="Datti Venkayyapeta"
            />

            <div className="hero-content">
                <p>Welcome to</p>
                <h2>Datti Venkayyapeta</h2>
                <p>United People • Stronger Community • Brighter Tomorrow</p>
                <button onClick={handleClick}>
                    Together for a Better Village →
                </button>
            </div>
        </section>
    );
}

export default Hero;
