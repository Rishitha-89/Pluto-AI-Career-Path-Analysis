import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

const SolarSystemBackground = () => {
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const containerRef = useRef(null);
    
    // Scroll-based parallax - optimized
    const { scrollY } = useScroll();
    const smoothScrollY = useSpring(scrollY, { stiffness: 30, damping: 30 });
    
    // Parallax transforms for different layers
    const starsY1 = useTransform(smoothScrollY, [0, 3000], [0, -250]);
    const starsY2 = useTransform(smoothScrollY, [0, 3000], [0, -120]);
    const nebulaY = useTransform(smoothScrollY, [0, 2500], [0, -150]);
    const solarSystemY = useTransform(smoothScrollY, [0, 1500], [0, -120]);
    const solarSystemScale = useTransform(smoothScrollY, [0, 1000], [1, 0.85]);

    // Throttled mouse tracking for performance
    useEffect(() => {
        let rafId = null;
        const handleMouseMove = (e) => {
            if (rafId) return;
            rafId = requestAnimationFrame(() => {
                const x = (e.clientX / window.innerWidth - 0.5) * 15;
                const y = (e.clientY / window.innerHeight - 0.5) * 15;
                setMousePos({ x, y });
                rafId = null;
            });
        };
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, []);

    // Enhanced star generation with varied colors and navigation stars
    const generateStars = useMemo(() => {
        const starColors = [
            'rgba(255,255,255,1)',      // White
            'rgba(200,220,255,1)',      // Blue-white (hot stars like Sirius)
            'rgba(255,250,220,1)',      // Yellow (sun-like)
            'rgba(255,220,180,1)',      // Orange (K-type stars)
            'rgba(255,180,180,1)',      // Red-ish (red giants)
            'rgba(170,200,255,1)',      // Blue (young O/B stars)
        ];
        
        const layers = [
            { count: 100, sizeRange: [0.3, 1], opacityRange: [0.12, 0.35] },
            { count: 60, sizeRange: [1, 2], opacityRange: [0.3, 0.6] },
            { count: 20, sizeRange: [2, 4], opacityRange: [0.6, 1] }
        ];

        return layers.map((layer, layerIndex) => {
            const stars = [];
            for (let i = 0; i < layer.count; i++) {
                const size = layer.sizeRange[0] + Math.random() * (layer.sizeRange[1] - layer.sizeRange[0]);
                const opacity = layer.opacityRange[0] + Math.random() * (layer.opacityRange[1] - layer.opacityRange[0]);
                const colorIndex = layerIndex === 2 ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * starColors.length);
                
                stars.push({
                    id: `${layerIndex}-${i}`,
                    size,
                    opacity,
                    x: Math.random() * 100,
                    y: Math.random() * 100,
                    twinkleDuration: 2.5 + Math.random() * 4,
                    delay: Math.random() * 6,
                    color: starColors[colorIndex],
                    glow: size > 2.5,
                    hasHalo: layerIndex === 2 && size > 3
                });
            }
            return { layerIndex, stars };
        });
    }, []);

    // Distant galaxy smudges for depth
    const galaxies = useMemo(() => [
        { x: 15, y: 20, width: 30, height: 12, rotation: 35, opacity: 0.04, type: 'spiral' },
        { x: 78, y: 35, width: 22, height: 18, rotation: -20, opacity: 0.035, type: 'elliptical' },
        { x: 55, y: 75, width: 25, height: 10, rotation: 60, opacity: 0.03, type: 'spiral' },
        { x: 88, y: 65, width: 18, height: 14, rotation: 0, opacity: 0.025, type: 'elliptical' }
    ], []);

    // Realistic planet configurations with proper proportions and textures
    // Actual relative sizes: Mercury(0.38), Venus(0.95), Earth(1), Mars(0.53), Jupiter(11.2), Saturn(9.4), Uranus(4), Neptune(3.9)
    // Using artistic logarithmic scaling for visibility while maintaining hierarchy
    const planets = useMemo(() => [
        { 
            name: 'mercury',
            size: 7,
            orbitSize: 90,
            duration: 12,
            gradient: 'radial-gradient(circle at 30% 30%, #d8d8d8 0%, #a8a8a8 35%, #787878 65%, #505050 100%)',
            shadow: 'inset -3px -2px 6px rgba(0,0,0,0.7)',
            glow: '0 0 4px rgba(180,180,180,0.15)',
            texture: 'cratered'
        },
        { 
            name: 'venus',
            size: 14,
            orbitSize: 130,
            duration: 28,
            gradient: 'radial-gradient(circle at 32% 28%, #fff5e6 0%, #f0d4a0 30%, #d8b068 60%, #b89050 100%)',
            shadow: 'inset -4px -3px 10px rgba(0,0,0,0.5)',
            glow: '0 0 18px rgba(255,200,100,0.25)',
            hasAtmosphere: true,
            atmosphereColor: 'rgba(255,220,150,0.12)',
            atmosphereSize: 1.15
        },
        { 
            name: 'earth',
            size: 15,
            orbitSize: 180,
            duration: 45,
            gradient: 'radial-gradient(circle at 35% 30%, #7eb5e8 0%, #4a90c7 25%, #2d6b9e 50%, #1e4a6e 80%, #0d2a40 100%)',
            shadow: 'inset -5px -3px 12px rgba(0,0,0,0.5)',
            glow: '0 0 20px rgba(100,180,255,0.35)',
            hasMoon: true,
            hasAtmosphere: true,
            atmosphereColor: 'rgba(150,200,255,0.1)',
            atmosphereSize: 1.12,
            hasClouds: true,
            hasContinent: true
        },
        { 
            name: 'mars',
            size: 9,
            orbitSize: 240,
            duration: 70,
            gradient: 'radial-gradient(circle at 30% 30%, #f4a582 0%, #d4715a 35%, #b84c35 65%, #8b2f1a 100%)',
            shadow: 'inset -4px -2px 8px rgba(0,0,0,0.6)',
            glow: '0 0 10px rgba(220,100,60,0.3)',
            hasIceCap: true
        },
        { 
            name: 'jupiter',
            size: 55,
            orbitSize: 360,
            duration: 140,
            gradient: 'radial-gradient(circle at 35% 30%, #f5e4c8 0%, #e8c898 20%, #d4a870 45%, #c4956a 70%, #a8805a 100%)',
            shadow: 'inset -12px -8px 25px rgba(0,0,0,0.4)',
            glow: '0 0 30px rgba(230,180,120,0.3)',
            bands: true,
            hasGreatRedSpot: true,
            moons: [
                { name: 'io', size: 3.5, orbitSize: 40, duration: 4.5, color: '#f5d442', volcanic: true },
                { name: 'europa', size: 3, orbitSize: 52, duration: 7, color: '#e8e4d8', icy: true },
                { name: 'ganymede', size: 4.5, orbitSize: 68, duration: 11, color: '#b8b0a0' },
                { name: 'callisto', size: 4, orbitSize: 85, duration: 18, color: '#6a6560', cratered: true }
            ]
        },
        { 
            name: 'saturn',
            size: 48,
            orbitSize: 480,
            duration: 200,
            gradient: 'radial-gradient(circle at 35% 28%, #f8f0d8 0%, #eadfbc 25%, #d4c490 55%, #b8a570 85%, #9a8a58 100%)',
            shadow: 'inset -10px -6px 20px rgba(0,0,0,0.35)',
            glow: '0 0 25px rgba(240,220,160,0.25)',
            hasRing: true,
            ringTilt: 26.7,
            moons: [
                { name: 'titan', size: 5, orbitSize: 75, duration: 16, color: '#e8a040', hasAtmosphere: true }
            ]
        },
        { 
            name: 'uranus',
            size: 22,
            orbitSize: 590,
            duration: 300,
            gradient: 'radial-gradient(circle at 35% 35%, #d4f0f0 0%, #a8e0e0 30%, #7ccbcb 60%, #55b0b0 100%)',
            shadow: 'inset -5px -3px 12px rgba(0,0,0,0.35)',
            glow: '0 0 15px rgba(130,220,220,0.35)',
            axialTilt: 98,
            hasRing: true,
            ringTilt: 98,
            ringOpacity: 0.15
        },
        { 
            name: 'neptune',
            size: 21,
            orbitSize: 700,
            duration: 400,
            gradient: 'radial-gradient(circle at 35% 32%, #7eb5f0 0%, #5090d8 35%, #3570c0 65%, #2050a8 100%)',
            shadow: 'inset -5px -3px 12px rgba(0,0,0,0.45)',
            glow: '0 0 18px rgba(80,140,240,0.4)',
            hasStorm: true
        },
        { 
            name: 'pluto',
            size: 4,
            orbitSize: 820,
            duration: 600,
            gradient: 'radial-gradient(circle at 30% 30%, #d8cfc0 0%, #b8a890 50%, #8a7860 100%)',
            shadow: 'inset -2px -1px 4px rgba(0,0,0,0.5)',
            glow: '0 0 4px rgba(200,180,150,0.15)',
            isDwarf: true,
            hasHeart: true
        }
    ], []);

    // Shooting stars
    const shootingStars = useMemo(() => [
        { delay: 0, startX: 20, startY: 10 },
        { delay: 8, startX: 70, startY: 8 },
        { delay: 18, startX: 45, startY: 15 },
    ], []);

    // Comet with tail
    const comet = useMemo(() => ({
        startX: 85,
        startY: 12,
        duration: 25,
        delay: 12
    }), []);

    // Nebula colors - simplified to 3
    const nebulae = useMemo(() => [
        { x: 20, y: 30, color: 'rgba(100,50,180,0.04)', size: 400 },
        { x: 75, y: 60, color: 'rgba(50,100,180,0.035)', size: 350 },
        { x: 50, y: 80, color: 'rgba(180,50,100,0.025)', size: 300 }
    ], []);

    return (
        <div 
            ref={containerRef}
            className="fixed inset-0 overflow-hidden pointer-events-none"
            style={{ 
                background: 'radial-gradient(ellipse at 30% 20%, #0a0a12 0%, #050508 50%, #020204 100%)',
                willChange: 'transform'
            }}
        >
            {/* Deep space background gradient */}
            <div 
                className="absolute inset-0"
                style={{
                    background: `
                        radial-gradient(ellipse at 20% 80%, rgba(25,15,45,0.3) 0%, transparent 50%),
                        radial-gradient(ellipse at 80% 30%, rgba(15,25,50,0.25) 0%, transparent 45%),
                        radial-gradient(ellipse at 50% 50%, rgba(10,10,20,0.5) 0%, transparent 70%)
                    `
                }}
            />

            {/* Distant galaxy smudges */}
            {galaxies.map((galaxy, i) => (
                <div
                    key={`galaxy-${i}`}
                    className="absolute"
                    style={{
                        left: `${galaxy.x}%`,
                        top: `${galaxy.y}%`,
                        width: galaxy.width,
                        height: galaxy.height,
                        transform: `rotate(${galaxy.rotation}deg)`,
                        background: galaxy.type === 'spiral' 
                            ? `radial-gradient(ellipse, rgba(200,180,255,${galaxy.opacity * 1.5}) 0%, rgba(150,130,200,${galaxy.opacity}) 30%, transparent 70%)`
                            : `radial-gradient(ellipse, rgba(255,220,180,${galaxy.opacity * 1.5}) 0%, rgba(200,180,150,${galaxy.opacity}) 40%, transparent 70%)`,
                        filter: 'blur(3px)',
                        opacity: 1
                    }}
                />
            ))}

            {/* Nebulae - simplified */}
            <motion.div 
                className="absolute inset-0"
                style={{ 
                    y: nebulaY,
                    willChange: 'transform'
                }}
            >
                {nebulae.map((nebula, i) => (
                    <div
                        key={`nebula-${i}`}
                        className="absolute rounded-full"
                        style={{
                            left: `${nebula.x}%`,
                            top: `${nebula.y}%`,
                            width: nebula.size,
                            height: nebula.size,
                            transform: 'translate(-50%, -50%)',
                            background: `radial-gradient(circle, ${nebula.color} 0%, transparent 70%)`,
                            filter: 'blur(60px)'
                        }}
                    />
                ))}
            </motion.div>

            {/* Star layers with parallax and varied colors */}
            {generateStars.map(({ layerIndex, stars }) => (
                <motion.div
                    key={layerIndex}
                    className="absolute inset-0"
                    style={{
                        y: layerIndex === 0 ? starsY1 : starsY2,
                        x: mousePos.x * (layerIndex + 1) * 0.5,
                        willChange: 'transform'
                    }}
                >
                    {stars.map(star => (
                        <div
                            key={star.id}
                            className="absolute rounded-full"
                            style={{
                                left: `${star.x}%`,
                                top: `${star.y}%`,
                                width: star.size,
                                height: star.size,
                                background: star.color || 'white',
                                opacity: star.opacity,
                                boxShadow: star.glow 
                                    ? `0 0 ${star.size * 2}px ${star.size}px ${star.color || 'rgba(255,255,255,0.5)'}`
                                    : star.hasHalo 
                                        ? `0 0 ${star.size * 3}px ${star.size * 1.5}px rgba(255,255,255,0.3), 0 0 ${star.size * 6}px ${star.size * 2}px rgba(200,220,255,0.15)`
                                        : 'none',
                                animation: `twinkle ${star.twinkleDuration}s ease-in-out infinite`,
                                animationDelay: `${star.delay}s`,
                                transform: 'translateZ(0)'
                            }}
                        />
                    ))}
                </motion.div>
            ))}

            {/* Solar system container */}
            <motion.div 
                className="absolute inset-0 flex items-center justify-center"
                style={{ 
                    y: solarSystemY,
                    scale: solarSystemScale,
                    x: mousePos.x * 0.3,
                    willChange: 'transform'
                }}
            >
                {/* Polished Sun with texture */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    
                    {/* Soft outer glow */}
                    <div 
                        className="absolute top-1/2 left-1/2 rounded-full"
                        style={{
                            width: 160,
                            height: 160,
                            marginLeft: -80,
                            marginTop: -80,
                            background: 'radial-gradient(circle, rgba(255,80,30,0.18) 0%, rgba(200,50,20,0.1) 40%, transparent 70%)',
                            filter: 'blur(12px)',
                            animation: 'sunGlow 8s ease-in-out infinite'
                        }}
                    />
                    
                    {/* Sun body with refined limb darkening */}
                    <div 
                        className="absolute top-1/2 left-1/2 rounded-full"
                        style={{
                            width: 72,
                            height: 72,
                            marginLeft: -36,
                            marginTop: -36,
                            background: 'radial-gradient(circle at 45% 45%, #ff7040 0%, #ff5530 20%, #e84525 40%, #d03518 60%, #b02812 80%, #8a1a0a 100%)',
                            boxShadow: `
                                0 0 25px 8px rgba(255,80,35,0.5),
                                0 0 50px 20px rgba(200,50,20,0.25),
                                inset -8px -8px 20px rgba(80,15,5,0.4),
                                inset 5px 5px 15px rgba(255,140,100,0.25)
                            `
                        }}
                    />
                    
                    {/* Textured surface layer */}
                    <div 
                        className="absolute top-1/2 left-1/2 rounded-full overflow-hidden"
                        style={{
                            width: 68,
                            height: 68,
                            marginLeft: -34,
                            marginTop: -34
                        }}
                    >
                        {/* Granulation texture - organic mottled effect */}
                        <div 
                            className="absolute inset-0 rounded-full"
                            style={{
                                background: `
                                    radial-gradient(ellipse 45% 40% at 28% 32%, rgba(255,160,110,0.45) 0%, transparent 100%),
                                    radial-gradient(ellipse 35% 45% at 68% 28%, rgba(255,140,90,0.35) 0%, transparent 100%),
                                    radial-gradient(ellipse 50% 35% at 75% 62%, rgba(255,130,80,0.3) 0%, transparent 100%),
                                    radial-gradient(ellipse 40% 50% at 35% 70%, rgba(255,120,70,0.35) 0%, transparent 100%),
                                    radial-gradient(ellipse 30% 30% at 52% 48%, rgba(255,170,120,0.4) 0%, transparent 100%)
                                `,
                                animation: 'granulation 12s ease-in-out infinite'
                            }}
                        />
                        {/* Secondary texture layer - counter animation */}
                        <div 
                            className="absolute inset-0 rounded-full"
                            style={{
                                background: `
                                    radial-gradient(ellipse 38% 32% at 42% 38%, rgba(255,150,100,0.3) 0%, transparent 100%),
                                    radial-gradient(ellipse 28% 35% at 62% 55%, rgba(255,135,85,0.25) 0%, transparent 100%),
                                    radial-gradient(ellipse 32% 28% at 25% 52%, rgba(255,145,95,0.28) 0%, transparent 100%)
                                `,
                                animation: 'granulation 10s ease-in-out infinite 4s reverse'
                            }}
                        />
                        {/* Bright active region */}
                        <div 
                            className="absolute rounded-full"
                            style={{
                                width: '28%',
                                height: '20%',
                                left: '35%',
                                top: '40%',
                                background: 'radial-gradient(ellipse, rgba(255,200,160,0.55) 0%, rgba(255,140,90,0.25) 60%, transparent 100%)',
                                filter: 'blur(2px)',
                                animation: 'sunPulse 8s ease-in-out infinite'
                            }}
                        />
                        {/* Dark cooler region - adds depth */}
                        <div 
                            className="absolute rounded-full"
                            style={{
                                width: '18%',
                                height: '14%',
                                left: '58%',
                                top: '55%',
                                background: 'radial-gradient(ellipse, rgba(140,40,20,0.35) 0%, transparent 100%)',
                                filter: 'blur(2px)'
                            }}
                        />
                    </div>
                </div>

                {/* Planets with enhanced details */}
                {planets.map((planet) => (
                    <div key={planet.name}>
                        {/* Orbit path */}
                        <div 
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                            style={{
                                width: planet.orbitSize * 2,
                                height: planet.orbitSize * 2,
                                border: `1px solid rgba(255,255,255,${planet.isDwarf ? 0.03 : 0.06})`,
                                boxShadow: `inset 0 0 20px rgba(255,255,255,${planet.isDwarf ? 0.01 : 0.02})`
                            }}
                        />
                        
                        {/* Planet orbit container */}
                        <div
                            className="absolute top-1/2 left-1/2"
                            style={{
                                width: planet.orbitSize * 2,
                                height: planet.orbitSize * 2,
                                marginLeft: -planet.orbitSize,
                                marginTop: -planet.orbitSize,
                                animation: `orbit ${planet.duration}s linear infinite`,
                                willChange: 'transform'
                            }}
                        >
                            {/* Planet position */}
                            <div
                                className="absolute"
                                style={{
                                    top: '50%',
                                    left: 0,
                                    marginTop: -planet.size / 2,
                                    marginLeft: -planet.size / 2,
                                    animation: `counter-orbit ${planet.duration}s linear infinite`,
                                    transform: planet.axialTilt ? `rotate(${planet.axialTilt}deg)` : 'none'
                                }}
                            >
                                {/* Atmosphere glow (for planets with atmosphere) */}
                                {planet.hasAtmosphere && (
                                    <div 
                                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                                        style={{
                                            width: planet.size * (planet.atmosphereSize || 1.15),
                                            height: planet.size * (planet.atmosphereSize || 1.15),
                                            background: `radial-gradient(circle, transparent 70%, ${planet.atmosphereColor} 100%)`,
                                            filter: 'blur(2px)'
                                        }}
                                    />
                                )}

                                {/* Saturn's multi-ring system */}
                                {planet.hasRing && planet.name === 'saturn' && (
                                    <div 
                                        className="absolute top-1/2 left-1/2"
                                        style={{
                                            width: planet.size * 2.6,
                                            height: planet.size * 0.8,
                                            marginLeft: -planet.size * 1.3,
                                            marginTop: -planet.size * 0.4,
                                            transform: `rotateX(72deg) rotate(${planet.ringTilt || 0}deg)`,
                                            background: `
                                                radial-gradient(ellipse, 
                                                    transparent 38%,
                                                    rgba(200,180,140,0.25) 40%,
                                                    rgba(220,200,160,0.3) 44%,
                                                    rgba(200,180,140,0.15) 47%,
                                                    transparent 48%,
                                                    transparent 49%,
                                                    rgba(210,190,150,0.35) 50%,
                                                    rgba(230,210,170,0.4) 56%,
                                                    rgba(210,190,150,0.2) 60%,
                                                    transparent 61%,
                                                    transparent 63%,
                                                    rgba(180,160,120,0.2) 65%,
                                                    rgba(200,180,140,0.25) 72%,
                                                    rgba(180,160,120,0.1) 78%,
                                                    transparent 80%
                                                )
                                            `,
                                            borderRadius: '50%'
                                        }}
                                    />
                                )}

                                {/* Uranus's faint ring */}
                                {planet.hasRing && planet.name === 'uranus' && (
                                    <div 
                                        className="absolute top-1/2 left-1/2"
                                        style={{
                                            width: planet.size * 2.2,
                                            height: planet.size * 0.5,
                                            marginLeft: -planet.size * 1.1,
                                            marginTop: -planet.size * 0.25,
                                            transform: `rotateX(72deg) rotate(${planet.ringTilt || 0}deg)`,
                                            background: `radial-gradient(ellipse, 
                                                transparent 40%,
                                                rgba(150,200,200,0.12) 45%,
                                                rgba(150,200,200,0.08) 55%,
                                                transparent 60%
                                            )`,
                                            borderRadius: '50%'
                                        }}
                                    />
                                )}

                                {/* Planet body */}
                                <div 
                                    className="rounded-full relative overflow-hidden"
                                    style={{
                                        width: planet.size,
                                        height: planet.size,
                                        background: planet.gradient,
                                        boxShadow: `${planet.shadow}, ${planet.glow}`,
                                        transform: 'translateZ(0)'
                                    }}
                                >
                                    {/* Jupiter's enhanced bands and Great Red Spot */}
                                    {planet.bands && (
                                        <>
                                            <div className="absolute w-full h-[2px] bg-gradient-to-r from-transparent via-amber-800/35 to-transparent" style={{ top: '18%' }} />
                                            <div className="absolute w-full h-[3px] bg-gradient-to-r from-transparent via-orange-900/30 to-transparent" style={{ top: '28%' }} />
                                            <div className="absolute w-full h-[4px] bg-gradient-to-r from-transparent via-amber-700/25 to-transparent" style={{ top: '42%' }} />
                                            <div className="absolute w-full h-[3px] bg-gradient-to-r from-transparent via-orange-800/30 to-transparent" style={{ top: '56%' }} />
                                            <div className="absolute w-full h-[2px] bg-gradient-to-r from-transparent via-amber-800/25 to-transparent" style={{ top: '70%' }} />
                                            <div className="absolute w-full h-[3px] bg-gradient-to-r from-transparent via-orange-900/20 to-transparent" style={{ top: '82%' }} />
                                        </>
                                    )}

                                    {/* Neptune's storm */}
                                    {planet.hasStorm && (
                                        <div 
                                            className="absolute rounded-full"
                                            style={{
                                                width: planet.size * 0.2,
                                                height: planet.size * 0.12,
                                                left: '60%',
                                                top: '35%',
                                                background: 'radial-gradient(ellipse, #90c0f0 0%, #6090d0 100%)',
                                                opacity: 0.6
                                            }}
                                        />
                                    )}

                                    {/* Earth's cloud layer */}
                                    {planet.hasClouds && (
                                        <div 
                                            className="absolute inset-0 rounded-full"
                                            style={{
                                                background: `
                                                    radial-gradient(ellipse at 30% 25%, rgba(255,255,255,0.4) 0%, transparent 25%),
                                                    radial-gradient(ellipse at 70% 40%, rgba(255,255,255,0.3) 0%, transparent 20%),
                                                    radial-gradient(ellipse at 45% 70%, rgba(255,255,255,0.35) 0%, transparent 22%),
                                                    radial-gradient(ellipse at 80% 75%, rgba(255,255,255,0.25) 0%, transparent 18%)
                                                `,
                                                animation: 'cloudDrift 30s linear infinite'
                                            }}
                                        />
                                    )}

                                    {/* Earth's continent hints */}
                                    {planet.hasContinent && (
                                        <>
                                            <div 
                                                className="absolute rounded-full"
                                                style={{
                                                    width: '35%',
                                                    height: '25%',
                                                    left: '20%',
                                                    top: '30%',
                                                    background: 'radial-gradient(ellipse, rgba(80,140,80,0.4) 0%, rgba(60,100,60,0.2) 100%)',
                                                    filter: 'blur(1px)'
                                                }}
                                            />
                                            <div 
                                                className="absolute rounded-full"
                                                style={{
                                                    width: '20%',
                                                    height: '30%',
                                                    left: '55%',
                                                    top: '35%',
                                                    background: 'radial-gradient(ellipse, rgba(100,150,80,0.35) 0%, rgba(70,110,60,0.15) 100%)',
                                                    filter: 'blur(1px)'
                                                }}
                                            />
                                        </>
                                    )}

                                    {/* Mars ice cap */}
                                    {planet.hasIceCap && (
                                        <div 
                                            className="absolute rounded-full"
                                            style={{
                                                width: '40%',
                                                height: '15%',
                                                left: '30%',
                                                top: '5%',
                                                background: 'radial-gradient(ellipse, rgba(255,255,255,0.7) 0%, rgba(220,230,240,0.4) 100%)',
                                                filter: 'blur(0.5px)'
                                            }}
                                        />
                                    )}

                                    {/* Pluto's heart feature */}
                                    {planet.hasHeart && (
                                        <div 
                                            className="absolute"
                                            style={{
                                                width: '40%',
                                                height: '30%',
                                                left: '30%',
                                                top: '35%',
                                                background: 'radial-gradient(ellipse, rgba(240,230,210,0.5) 0%, rgba(200,180,160,0.2) 100%)',
                                                borderRadius: '50% 50% 50% 50%',
                                                filter: 'blur(0.5px)'
                                            }}
                                        />
                                    )}
                                </div>

                                {/* Earth's moon with craters */}
                                {planet.hasMoon && planet.name === 'earth' && (
                                    <div
                                        className="absolute top-1/2 left-1/2"
                                        style={{ animation: 'orbit 8s linear infinite' }}
                                    >
                                        <div 
                                            className="rounded-full relative overflow-hidden"
                                            style={{
                                                width: 5,
                                                height: 5,
                                                marginLeft: planet.size * 0.9,
                                                marginTop: -2.5,
                                                background: 'radial-gradient(circle at 30% 30%, #e8e8e8 0%, #a8a8a8 60%, #707070 100%)',
                                                boxShadow: 'inset -1px -1px 3px rgba(0,0,0,0.4)'
                                            }}
                                        >
                                            {/* Moon craters */}
                                            <div className="absolute rounded-full" style={{ width: 1, height: 1, top: '30%', left: '50%', background: 'rgba(100,100,100,0.4)' }} />
                                            <div className="absolute rounded-full" style={{ width: 0.8, height: 0.8, top: '55%', left: '30%', background: 'rgba(90,90,90,0.3)' }} />
                                        </div>
                                    </div>
                                )}

                                {/* Galilean moons for Jupiter */}
                                {planet.moons && planet.moons.map((moon) => (
                                    <div
                                        key={moon.name}
                                        className="absolute top-1/2 left-1/2"
                                        style={{ 
                                            animation: `orbit ${moon.duration}s linear infinite`,
                                            willChange: 'transform'
                                        }}
                                    >
                                        <div 
                                            className="rounded-full"
                                            style={{
                                                width: moon.size,
                                                height: moon.size,
                                                marginLeft: moon.orbitSize,
                                                marginTop: -moon.size / 2,
                                                background: moon.volcanic 
                                                    ? `radial-gradient(circle at 30% 30%, #f8e060 0%, ${moon.color} 60%, #c0a020 100%)`
                                                    : moon.icy 
                                                        ? `radial-gradient(circle at 30% 30%, #f0f0f5 0%, ${moon.color} 100%)`
                                                        : `radial-gradient(circle at 30% 30%, ${moon.color} 0%, ${moon.color}88 100%)`,
                                                boxShadow: moon.hasAtmosphere 
                                                    ? `inset -1px -1px 2px rgba(0,0,0,0.3), 0 0 4px rgba(232,160,64,0.3)`
                                                    : 'inset -1px -1px 2px rgba(0,0,0,0.3)'
                                            }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {/* Enhanced asteroid belt */}
                <div 
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ 
                        width: 660,
                        height: 660,
                        animation: 'orbit 500s linear infinite'
                    }}
                >
                    {[...Array(40)].map((_, i) => {
                        const angle = (i / 40) * 360 + Math.random() * 9;
                        const distance = 310 + Math.random() * 25;
                        const size = 0.4 + Math.random() * 1.2;
                        const opacity = 0.15 + Math.random() * 0.25;
                        return (
                            <div
                                key={i}
                                className="absolute rounded-full"
                                style={{
                                    width: size,
                                    height: size,
                                    left: `calc(50% + ${Math.cos(angle * Math.PI / 180) * distance}px)`,
                                    top: `calc(50% + ${Math.sin(angle * Math.PI / 180) * distance}px)`,
                                    background: `rgba(${140 + Math.random() * 40}, ${130 + Math.random() * 40}, ${120 + Math.random() * 40}, ${opacity})`
                                }}
                            />
                        );
                    })}
                </div>
            </motion.div>

            {/* Shooting stars */}
            {shootingStars.map((star, i) => (
                <div
                    key={i}
                    className="absolute"
                    style={{
                        top: `${star.startY}%`,
                        left: `${star.startX}%`,
                        animation: `shooting-star 2.5s ease-out infinite`,
                        animationDelay: `${star.delay}s`
                    }}
                >
                    <div 
                        className="w-1.5 h-1.5 rounded-full bg-white"
                        style={{ boxShadow: '0 0 6px 2px rgba(255,255,255,0.6)' }}
                    />
                    <div 
                        className="absolute top-1/2 right-full -translate-y-1/2 h-[1px] w-20"
                        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6))' }}
                    />
                </div>
            ))}

            {/* Comet with tail */}
            <div
                className="absolute"
                style={{
                    top: `${comet.startY}%`,
                    left: `${comet.startX}%`,
                    animation: `comet-pass ${comet.duration}s ease-in-out infinite`,
                    animationDelay: `${comet.delay}s`
                }}
            >
                {/* Comet nucleus */}
                <div 
                    className="w-2 h-2 rounded-full"
                    style={{ 
                        background: 'radial-gradient(circle at 30% 30%, #e8e4d8 0%, #a8a090 100%)',
                        boxShadow: '0 0 8px 3px rgba(180,200,255,0.4)'
                    }}
                />
                {/* Comet tail */}
                <div 
                    className="absolute top-1/2 right-full -translate-y-1/2"
                    style={{
                        width: 80,
                        height: 8,
                        background: 'linear-gradient(90deg, transparent 0%, rgba(180,200,255,0.15) 30%, rgba(200,220,255,0.4) 100%)',
                        filter: 'blur(2px)',
                        transformOrigin: 'right center'
                    }}
                />
                {/* Ion tail (bluer, thinner) */}
                <div 
                    className="absolute top-1/2 right-full -translate-y-1/2"
                    style={{
                        width: 100,
                        height: 2,
                        marginTop: -4,
                        background: 'linear-gradient(90deg, transparent 0%, rgba(100,150,255,0.2) 50%, rgba(150,180,255,0.5) 100%)',
                        filter: 'blur(1px)',
                        transform: 'rotate(-8deg)',
                        transformOrigin: 'right center'
                    }}
                />
            </div>

            {/* Gradient overlays for content readability */}
            <div 
                className="absolute inset-x-0 bottom-0 h-[50vh] pointer-events-none"
                style={{
                    background: 'linear-gradient(to top, #0a0a0f 0%, rgba(10,10,15,0.8) 40%, transparent 100%)'
                }}
            />
            <div 
                className="absolute inset-x-0 top-0 h-[20vh] pointer-events-none"
                style={{
                    background: 'linear-gradient(to bottom, rgba(10,10,15,0.4) 0%, transparent 100%)'
                }}
            />
            
            {/* Vignette effect */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)] pointer-events-none" />

            {/* CSS Animations */}
            <style>{`
                @keyframes twinkle {
                    0%, 100% { opacity: 0.3; transform: scale(0.9) translateZ(0); }
                    50% { opacity: 1; transform: scale(1.1) translateZ(0); }
                }
                @keyframes orbit {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                @keyframes counter-orbit {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(-360deg); }
                }
                @keyframes shooting-star {
                    0% { transform: translate(0, 0) rotate(45deg); opacity: 0; }
                    10% { opacity: 1; }
                    70% { opacity: 1; }
                    100% { transform: translate(200px, 200px) rotate(45deg); opacity: 0; }
                }
                @keyframes comet-pass {
                    0% { transform: translate(0, 0) rotate(35deg); opacity: 0; }
                    5% { opacity: 0.8; }
                    50% { opacity: 0.9; }
                    95% { opacity: 0.6; }
                    100% { transform: translate(-400px, 300px) rotate(35deg); opacity: 0; }
                }
                @keyframes outerCoronaPulse {
                    0%, 100% { transform: scale(1); opacity: 0.7; }
                    50% { transform: scale(1.08); opacity: 1; }
                }
                @keyframes coronaPulse {
                    0%, 100% { transform: scale(1); opacity: 0.65; }
                    35% { transform: scale(1.06); opacity: 0.9; }
                    65% { transform: scale(1.1); opacity: 1; }
                }
                @keyframes innerCoronaPulse {
                    0%, 100% { transform: scale(1); opacity: 0.75; }
                    50% { transform: scale(1.05); opacity: 1; }
                }
                @keyframes coronaSpin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                @keyframes sunGlow {
                    0%, 100% { opacity: 0.8; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.05); }
                }
                @keyframes sunPulse {
                    0%, 100% { opacity: 0.85; transform: scale(1); }
                    50% { opacity: 1; transform: scale(1.04); }
                }
                @keyframes sunSurface {
                    0%, 100% { opacity: 0.6; transform: translate(0, 0); }
                    33% { opacity: 0.8; transform: translate(2px, 1px); }
                    66% { opacity: 0.7; transform: translate(-1px, 2px); }
                }
                @keyframes flareWave {
                    0%, 100% { opacity: 0.6; transform: scaleX(1) scaleY(1); }
                    25% { opacity: 0.9; transform: scaleX(1.3) scaleY(0.9); }
                    50% { opacity: 0.7; transform: scaleX(1.1) scaleY(1.1); }
                    75% { opacity: 0.85; transform: scaleX(1.2) scaleY(0.95); }
                }
                @keyframes chromospherePulse {
                    0%, 100% { transform: scale(1); opacity: 0.85; }
                    20% { transform: scale(1.04); opacity: 1; }
                    40% { transform: scale(1.02); opacity: 0.9; }
                    60% { transform: scale(1.06); opacity: 1; }
                    80% { transform: scale(1.03); opacity: 0.92; }
                }
                @keyframes granulation {
                    0%, 100% { opacity: 0.85; transform: scale(1) rotate(0deg); }
                    20% { opacity: 1; transform: scale(1.015) rotate(0.5deg); }
                    40% { opacity: 0.88; transform: scale(0.99) rotate(-0.3deg); }
                    60% { opacity: 0.95; transform: scale(1.01) rotate(0.4deg); }
                    80% { opacity: 0.9; transform: scale(0.995) rotate(-0.5deg); }
                }
                @keyframes sunspotPulse {
                    0%, 100% { opacity: 0.7; transform: scale(1); }
                    30% { opacity: 0.5; transform: scale(0.92); }
                    60% { opacity: 0.65; transform: scale(0.96); }
                }
                @keyframes prominenceWave {
                    0%, 100% { opacity: 0.6; transform: scaleY(1) scaleX(1) rotate(0deg); }
                    15% { opacity: 0.85; transform: scaleY(1.15) scaleX(0.95) rotate(3deg); }
                    30% { opacity: 0.7; transform: scaleY(1.05) scaleX(1.02) rotate(-2deg); }
                    50% { opacity: 0.9; transform: scaleY(1.2) scaleX(0.92) rotate(4deg); }
                    70% { opacity: 0.75; transform: scaleY(1.08) scaleX(0.98) rotate(-1deg); }
                    85% { opacity: 0.65; transform: scaleY(0.95) scaleX(1.03) rotate(2deg); }
                }
                @keyframes cmeEjection {
                    0%, 85%, 100% { opacity: 0; transform: scaleX(1) translateX(0); }
                    88% { opacity: 0.7; transform: scaleX(1.1) translateX(5px); }
                    92% { opacity: 0.9; transform: scaleX(1.4) translateX(15px); }
                    96% { opacity: 0.5; transform: scaleX(1.8) translateX(30px); }
                    99% { opacity: 0.15; transform: scaleX(2.2) translateX(50px); }
                }
                @keyframes spotDrift {
                    0%, 100% { transform: translateX(0); }
                    50% { transform: translateX(-2px); }
                }
                @keyframes cloudDrift {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                
                @media (prefers-reduced-motion: reduce) {
                    * {
                        animation-duration: 0.01ms !important;
                        animation-iteration-count: 1 !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default SolarSystemBackground;
