/*
 * Travel — base de dados dos tours
 * -------------------------------------------------------------------------
 * Uma fonte só para o catálogo e para a página de detalhe. O texto que muda
 * com o idioma continua em idiomas/*.js; aqui ficam apenas os dados que não
 * se traduzem (preço, coordenadas, fotos, horários, nomes e notas).
 *
 * Coordenadas reais aproximadas de cada destino, usadas pelo mapa.
 */
(() => {
    'use strict';

    const TOURS = [
        {
            id: 'natureza',
            title: 'Você e a Natureza',
            place: 'Vale do Cerrado',
            category: 'Natureza',
            price: 500,
            rating: 5.0,
            hours: 6,
            duration: '6h',
            image: '../Assets/tour-02.png',
            position: 'center',
            tags: ['trilha leve', 'mirante', 'cachoeira'],
            order: 0,
            region: 'Goiás · Brasil',
            coords: { lat: -16.05, lng: -47.55 },
            gallery: ['../Assets/tour-02.png', '../Assets/fundo-01.png', '../Assets/Viagens-03.png'],
            groupMax: 8,
            difficulty: 'leve',
            departureTimes: ['06:30', '09:00', '14:00'],
            guide: { name: 'Marina Alves', years: 9 },
            reviewCount: 214,
            reviews: [
                { author: 'Camila R.', date: '2026-09-14', rating: 5, text: 'review.1' },
                { author: 'André M.', date: '2026-08-02', rating: 5, text: 'review.2' },
                { author: 'Beatriz F.', date: '2026-07-19', rating: 4, text: 'review.3' }
            ]
        },
        {
            id: 'jipe',
            title: 'Passeio de Jipe',
            place: 'Serra da Canastra',
            category: 'Aventura',
            price: 1000,
            rating: 4.9,
            hours: 8,
            duration: 'Dia inteiro',
            image: '../Assets/tour-01.png',
            position: 'center',
            tags: ['4x4', 'adrenalina', 'cachoeira'],
            order: 1,
            region: 'Minas Gerais · Brasil',
            coords: { lat: -20.25, lng: -46.45 },
            gallery: ['../Assets/tour-01.png', '../Assets/fundo-01.png', '../Assets/Viagens-02.png'],
            groupMax: 6,
            difficulty: 'leve',
            departureTimes: ['07:00', '08:30'],
            guide: { name: 'Rafael Nunes', years: 12 },
            reviewCount: 178,
            reviews: [
                { author: 'Thiago P.', date: '2026-09-28', rating: 5, text: 'review.5' },
                { author: 'Larissa C.', date: '2026-08-16', rating: 5, text: 'review.7' },
                { author: 'Gustavo A.', date: '2026-06-30', rating: 4, text: 'review.10' }
            ]
        },
        {
            id: 'trilha',
            title: 'Passeio de Trilha',
            place: 'Chapada dos Veadeiros',
            category: 'Aventura',
            price: 780,
            rating: 5.0,
            hours: 5,
            duration: '5h',
            image: '../Assets/tour-03.png',
            position: 'center',
            tags: ['trilha', 'cachoeira', 'guia'],
            order: 2,
            region: 'Goiás · Brasil',
            coords: { lat: -14.13, lng: -47.52 },
            gallery: ['../Assets/tour-03.png', '../Assets/fundo-01.png', '../Assets/Viagens-03.png'],
            groupMax: 10,
            difficulty: 'moderada',
            departureTimes: ['07:30', '08:00'],
            guide: { name: 'Joana Pires', years: 7 },
            reviewCount: 96,
            reviews: [
                { author: 'Renata L.', date: '2026-10-03', rating: 5, text: 'review.2' },
                { author: 'Felipe S.', date: '2026-09-11', rating: 5, text: 'review.12' },
                { author: 'Marta N.', date: '2026-07-22', rating: 5, text: 'review.4' }
            ]
        },
        {
            id: 'praia',
            title: 'Passeios de Praia',
            place: 'Litoral Norte',
            category: 'Praia',
            price: 1150,
            rating: 5.0,
            hours: 9,
            duration: 'Dia inteiro',
            image: '../Assets/tour-04.jpg',
            position: 'center 42%',
            tags: ['praia', 'barco', 'snorkel'],
            order: 3,
            region: 'Bahia · Brasil',
            coords: { lat: -12.58, lng: -38.0 },
            gallery: ['../Assets/tour-04.jpg', '../Assets/Background-final.png', '../Assets/Viagens-01.png'],
            groupMax: 12,
            difficulty: 'leve',
            departureTimes: ['08:00', '10:00'],
            guide: { name: 'Caio Menezes', years: 10 },
            reviewCount: 241,
            reviews: [
                { author: 'Juliana T.', date: '2026-10-12', rating: 5, text: 'review.6' },
                { author: 'Marcos V.', date: '2026-09-05', rating: 5, text: 'review.9' },
                { author: 'Sofia D.', date: '2026-08-21', rating: 5, text: 'review.11' }
            ]
        },
        {
            id: 'ilha',
            title: 'Ilha Com Natureza Bonita',
            place: 'Fernando de Noronha',
            category: 'Ilha',
            price: 1480,
            rating: 4.8,
            hours: 16,
            duration: '2 dias',
            image: '../Assets/Viagens-01.png',
            position: 'center',
            tags: ['ilha', 'mergulho', 'natureza'],
            order: 4,
            region: 'Pernambuco · Brasil',
            coords: { lat: -3.8576, lng: -32.4297 },
            gallery: ['../Assets/Viagens-01.png', '../Assets/Background-final.png', '../Assets/tour-04.jpg'],
            groupMax: 8,
            difficulty: 'moderada',
            departureTimes: ['08:00', '09:30'],
            guide: { name: 'Luiza Barros', years: 8 },
            reviewCount: 132,
            reviews: [
                { author: 'Helena G.', date: '2026-09-19', rating: 5, text: 'review.5' },
                { author: 'Rafael B.', date: '2026-08-08', rating: 5, text: 'review.3' },
                { author: 'Paula M.', date: '2026-06-27', rating: 4, text: 'review.8' }
            ]
        },
        {
            id: 'montanhas',
            title: 'Caminhadas Nas Montanhas',
            place: 'Serra do Cipó',
            category: 'Montanha',
            price: 690,
            rating: 4.9,
            hours: 7,
            duration: '7h',
            image: '../Assets/Viagens-03.png',
            position: 'center 58%',
            tags: ['montanha', 'nascer do sol', 'trilha'],
            order: 5,
            region: 'Minas Gerais · Brasil',
            coords: { lat: -19.34, lng: -43.6 },
            gallery: ['../Assets/Viagens-03.png', '../Assets/fundo-01.png', '../Assets/Viagens-02.png'],
            groupMax: 8,
            difficulty: 'moderada',
            departureTimes: ['04:30', '05:00'],
            guide: { name: 'Pedro Sá', years: 14 },
            reviewCount: 87,
            reviews: [
                { author: 'Isabela F.', date: '2026-09-30', rating: 5, text: 'review.2' },
                { author: 'Bruno C.', date: '2026-08-25', rating: 5, text: 'review.12' },
                { author: 'Clara E.', date: '2026-07-14', rating: 4, text: 'review.4' }
            ]
        },
        {
            id: 'farol',
            title: 'Farol ao Amanhecer',
            place: 'Costa do Descobrimento',
            category: 'Natureza',
            price: 320,
            rating: 4.7,
            hours: 3,
            duration: '3h',
            image: '../Assets/background-farol.png',
            position: 'center 46%',
            tags: ['farol', 'amanhecer', 'fotografia'],
            order: 6,
            region: 'Bahia · Brasil',
            coords: { lat: -16.85, lng: -39.1 },
            gallery: ['../Assets/background-farol.png', '../Assets/fundo-01.png', '../Assets/Background-final.png'],
            groupMax: 10,
            difficulty: 'leve',
            departureTimes: ['05:00', '05:30'],
            guide: { name: 'Ana Clara', years: 6 },
            reviewCount: 64,
            reviews: [
                { author: 'Diego R.', date: '2026-10-06', rating: 5, text: 'review.2' },
                { author: 'Lúcia A.', date: '2026-08-29', rating: 4, text: 'review.3' },
                { author: 'Vitor H.', date: '2026-07-05', rating: 5, text: 'review.1' }
            ]
        },
        {
            id: 'mar',
            title: 'Mar Aberto',
            place: 'Baía dos Golfinhos',
            category: 'Praia',
            price: 940,
            rating: 4.8,
            hours: 6,
            duration: '6h',
            image: '../Assets/Background-final.png',
            position: 'center',
            tags: ['barco', 'mar', 'golfinhos'],
            order: 7,
            region: 'Pernambuco · Brasil',
            coords: { lat: -3.865, lng: -32.44 },
            gallery: ['../Assets/Background-final.png', '../Assets/Viagens-01.png', '../Assets/tour-04.jpg'],
            groupMax: 10,
            difficulty: 'leve',
            departureTimes: ['08:30', '10:00', '13:00'],
            guide: { name: 'Tiago Freitas', years: 11 },
            reviewCount: 119,
            reviews: [
                { author: 'Marina O.', date: '2026-09-22', rating: 5, text: 'review.9' },
                { author: 'Eduardo L.', date: '2026-08-11', rating: 5, text: 'review.5' },
                { author: 'Nina P.', date: '2026-06-19', rating: 4, text: 'review.11' }
            ]
        },
        {
            id: 'litoral',
            title: 'Litoral Selvagem',
            place: 'Praia do Espelho',
            category: 'Praia',
            price: 1260,
            rating: 4.9,
            hours: 9,
            duration: 'Dia inteiro',
            image: '../Assets/fundo-01.png',
            position: 'center 56%',
            tags: ['praia', 'off-road', 'pôr do sol'],
            order: 8,
            region: 'Bahia · Brasil',
            coords: { lat: -16.48, lng: -39.08 },
            gallery: ['../Assets/fundo-01.png', '../Assets/tour-04.jpg', '../Assets/Background-final.png'],
            groupMax: 8,
            difficulty: 'leve',
            departureTimes: ['08:00'],
            guide: { name: 'Beatriz Luz', years: 9 },
            reviewCount: 153,
            reviews: [
                { author: 'Fernanda S.', date: '2026-10-01', rating: 5, text: 'review.6' },
                { author: 'Otávio M.', date: '2026-08-18', rating: 5, text: 'review.8' },
                { author: 'Elisa C.', date: '2026-07-09', rating: 5, text: 'review.10' }
            ]
        },
        {
            id: 'clima',
            title: 'Clima No Travel',
            place: 'Pico da Bandeira',
            category: 'Montanha',
            price: 450,
            rating: 4.6,
            hours: 4,
            duration: '4h',
            image: '../Assets/Viagens-02.png',
            position: 'center 50%',
            tags: ['mirante', 'clima', 'fotografia'],
            order: 9,
            region: 'Espírito Santo · Brasil',
            coords: { lat: -20.435, lng: -41.795 },
            gallery: ['../Assets/Viagens-02.png', '../Assets/fundo-01.png', '../Assets/Viagens-03.png'],
            groupMax: 8,
            difficulty: 'intensa',
            departureTimes: ['03:30', '04:00'],
            guide: { name: 'Samuel Rocha', years: 13 },
            reviewCount: 72,
            reviews: [
                { author: 'Amanda V.', date: '2026-09-08', rating: 5, text: 'review.2' },
                { author: 'Henrique D.', date: '2026-07-30', rating: 4, text: 'review.12' },
                { author: 'Teresa B.', date: '2026-06-12', rating: 5, text: 'review.1' }
            ]
        }
    ];

    window.TRAVEL_TOURS = TOURS;
    window.TRAVEL_ITINERARY_KEY = 'travel.catalogo.roteiro.v1';
})();
