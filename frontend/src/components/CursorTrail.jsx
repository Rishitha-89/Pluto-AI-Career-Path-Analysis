import React, { useEffect, useRef } from 'react';

const CursorTrail = () => {
    const canvasRef = useRef(null);
    const particlesRef = useRef([]);
    const mouseRef = useRef({ x: 0, y: 0, initialized: false });
    const animationRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Track pointer movement with interpolation for fast moves
        const emitParticles = (fromX, fromY, toX, toY) => {
            const dx = toX - fromX;
            const dy = toY - fromY;
            const distance = Math.hypot(dx, dy) || 1;
            const steps = Math.min(10, Math.max(1, Math.ceil(distance / 5)));
            for (let i = 0; i < steps; i++) {
                const t = i / steps;
                const x = fromX + dx * t + (Math.random() - 0.5) * 6;
                const y = fromY + dy * t + (Math.random() - 0.5) * 6;
                particlesRef.current.push({
                    x,
                    y,
                    size: Math.random() * 2.5 + 1,
                    speedX: (Math.random() - 0.5) * 0.8,
                    speedY: (Math.random() - 0.5) * 0.8,
                    opacity: 1,
                    decay: Math.random() * 0.02 + 0.012,
                    color: Math.random() > 0.5 ? '#ffffff' : '#e8e8ff'
                });
            }
        };

        const handlePointerMove = (e) => {
            const { clientX, clientY } = e;

            if (!mouseRef.current.initialized) {
                mouseRef.current = { x: clientX, y: clientY, initialized: true };
                return;
            }

            emitParticles(mouseRef.current.x, mouseRef.current.y, clientX, clientY);
            mouseRef.current = { x: clientX, y: clientY, initialized: true };
        };

        const handlePointerDown = (e) => {
            const { clientX, clientY } = e;
            mouseRef.current = { x: clientX, y: clientY, initialized: true };
            emitParticles(clientX, clientY, clientX, clientY);
        };

        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('pointerdown', handlePointerDown, { passive: true });

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Update and draw particles
            particlesRef.current = particlesRef.current.filter(particle => {
                // Update particle
                particle.x += particle.speedX;
                particle.y += particle.speedY;
                particle.opacity -= particle.decay;

                // Draw particle if still visible
                if (particle.opacity > 0) {
                    ctx.save();
                    ctx.globalAlpha = particle.opacity;
                    
                    // Create gradient for glow effect
                    const gradient = ctx.createRadialGradient(
                        particle.x, particle.y, 0,
                        particle.x, particle.y, particle.size * 2
                    );
                    gradient.addColorStop(0, particle.color);
                    gradient.addColorStop(1, 'transparent');
                    
                    ctx.fillStyle = gradient;
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size * 2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Draw bright center
                    ctx.fillStyle = particle.color;
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                    
                    ctx.restore();
                    return true;
                }
                return false;
            });

            // Keep particles array from growing too large
            if (particlesRef.current.length > 800) {
                particlesRef.current = particlesRef.current.slice(-600);
            }

            animationRef.current = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerdown', handlePointerDown);
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-50"
            style={{ mixBlendMode: 'screen' }}
        />
    );
};

export default CursorTrail;
