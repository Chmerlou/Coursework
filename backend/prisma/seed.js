import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[seed] Cleaning database...');
  await prisma.catch.deleteMany();
  await prisma.bankVisit.deleteMany();
  await prisma.tripCrew.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.fishingBank.deleteMany();
  await prisma.fishSpecies.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.crewMember.deleteMany();
  await prisma.position.deleteMany();
  await prisma.vessel.deleteMany();
  await prisma.user.deleteMany();

  console.log('[seed] Creating positions...');
  const positionsData = ['Капитан', 'Боцман', 'Матрос', 'Кок', 'Моторист', 'Механик', 'Рыбмастер'];
  const positions = {};
  for (const name of positionsData) {
    const p = await prisma.position.create({ data: { name } });
    positions[name] = p;
  }

  console.log('[seed] Creating fish species...');
  const speciesList = [
    { name: 'Треска', latinName: 'Gadus morhua' },
    { name: 'Пикша', latinName: 'Melanogrammus aeglefinus' },
    { name: 'Сайда', latinName: 'Pollachius virens' },
    { name: 'Мойва', latinName: 'Mallotus villosus' },
    { name: 'Минтай', latinName: 'Gadus chalcogrammus' },
    { name: 'Сельдь', latinName: 'Clupea harengus' },
    { name: 'Палтус', latinName: 'Hippoglossus hippoglossus' },
  ];
  const species = {};
  for (const sp of speciesList) {
    const s = await prisma.fishSpecies.create({ data: sp });
    species[sp.name] = s;
  }

  console.log('[seed] Creating fishing banks...');
  const banksData = [
    { name: 'Банка Нордкап', sea: 'Баренцево море', latitude: 71.16, longitude: 25.78, depth: 280 },
    { name: 'Мурманская банка', sea: 'Баренцево море', latitude: 70.5, longitude: 36.5, depth: 200 },
    { name: 'Демидовская банка', sea: 'Баренцево море', latitude: 71.8, longitude: 41.2, depth: 320 },
    { name: 'Гусиная банка', sea: 'Норвежское море', latitude: 72.4, longitude: 30.1, depth: 250 },
    { name: 'Копытовская банка', sea: 'Баренцево море', latitude: 69.7, longitude: 38.4, depth: 180 },
    { name: 'Шпицбергенская мелководная', sea: 'Норвежское море', latitude: 76.5, longitude: 18.2, depth: 150 },
  ];
  const banks = {};
  for (const b of banksData) {
    const bank = await prisma.fishingBank.create({ data: b });
    banks[b.name] = bank;
  }

  console.log('[seed] Creating users...');
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@flotiliya.ru',
      passwordHash,
      fullName: 'Администратор Системы',
      role: 'admin',
      phone: '+79210000000',
    },
  });
  await prisma.crewMember.create({ data: { userId: admin.id, fullName: admin.fullName, phone: admin.phone } });

  const captainUser = await prisma.user.create({
    data: {
      email: 'captain@flotiliya.ru',
      passwordHash,
      fullName: 'Петров Андрей Викторович',
      role: 'captain',
      phone: '+79215551122',
    },
  });
  const captainCm = await prisma.crewMember.create({
    data: { userId: captainUser.id, fullName: captainUser.fullName, phone: captainUser.phone, address: 'г. Мурманск, ул. Морская, д. 5' },
  });

  const crewUser = await prisma.user.create({
    data: {
      email: 'crew@flotiliya.ru',
      passwordHash,
      fullName: 'Иванов Дмитрий Леонидович',
      role: 'crew',
      phone: '+79214567890',
      address: 'г. Мурманск, ул. Рыбацкая, д. 12, кв. 34',
    },
  });
  const crewCm = await prisma.crewMember.create({
    data: { userId: crewUser.id, fullName: crewUser.fullName, phone: crewUser.phone, address: crewUser.address },
  });

  console.log('[seed] Creating crew members (without user)...');
  const extraCrew = [
    { fullName: 'Сидоров Михаил Константинович', phone: '+79211112233', address: 'г. Мурманск' },
    { fullName: 'Козлов Роман Николаевич', phone: '+79212223344', address: 'г. Мурманск' },
    { fullName: 'Фёдоров Сергей Владимирович', phone: '+79213334455', address: 'г. Архангельск' },
    { fullName: 'Новиков Григорий Алексеевич', phone: '+79214445566', address: 'г. Мурманск' },
    { fullName: 'Кузнецов Игорь Семёнович', phone: '+79215556677', address: 'г. Мурманск' },
    { fullName: 'Соколов Артём Павлович', phone: '+79216667788', address: 'г. Мурманск' },
    { fullName: 'Морозов Денис Эдуардович', phone: '+79217778899', address: 'г. Архангельск' },
    { fullName: 'Волков Никита Андреевич', phone: '+79218889900', address: 'г. Мурманск' },
  ];
  const crewMembers = [crewCm, captainCm];
  for (const c of extraCrew) {
    const cm = await prisma.crewMember.create({ data: c });
    crewMembers.push(cm);
  }

  console.log('[seed] Creating vessels...');
  const vesselsData = [
    { name: 'Северный Охотник', type: 'Траулер', registrationNo: 'МУ-2018-1147', displacementTons: 1850, builtYear: 2018, lengthMeters: 72, homePort: 'Мурманск', engineModel: 'MAN 12V32/40', enginePower: 3600, crewCapacity: 24, status: 'at_sea' },
    { name: 'Баренцев Странник', type: 'Сейнер', registrationNo: 'МУ-2015-0892', displacementTons: 920, builtYear: 2015, lengthMeters: 52, homePort: 'Архангельск', engineModel: 'Caterpillar 3516', enginePower: 2100, crewCapacity: 16, status: 'in_port' },
    { name: 'Арктик Фортуна', type: 'Траулер', registrationNo: 'МУ-2020-1356', displacementTons: 2100, builtYear: 2020, lengthMeters: 78, homePort: 'Мурманск', engineModel: 'Wärtsilä 9L20', enginePower: 4200, crewCapacity: 28, status: 'maintenance' },
    { name: 'Норд-Ост', type: 'Сейнер', registrationNo: 'АР-2017-0445', displacementTons: 750, builtYear: 2017, lengthMeters: 48, homePort: 'Архангельск', engineModel: 'Volvo Penta D16', enginePower: 1800, crewCapacity: 14, status: 'in_port' },
    { name: 'Белое Море', type: 'Сейнер', registrationNo: 'АР-2019-0987', displacementTons: 880, builtYear: 2019, lengthMeters: 50, homePort: 'Архангельск', engineModel: 'Cummins QSK60', enginePower: 2000, crewCapacity: 15, status: 'in_port' },
  ];
  const vessels = [];
  for (const v of vesselsData) {
    const created = await prisma.vessel.create({ data: v });
    vessels.push(created);
  }

  console.log('[seed] Creating trips...');
  // Active trip — Северный Охотник (matches mockups)
  const activeTrip = await prisma.trip.create({
    data: {
      code: 'РЕЙ-2025-047',
      vesselId: vessels[0].id,
      captainId: captainUser.id,
      departureDate: new Date('2025-04-28'),
      plannedReturn: new Date('2025-05-15'),
      status: 'active',
      crew: {
        create: [
          { crewMemberId: captainCm.id, positionId: positions['Капитан'].id },
          { crewMemberId: crewMembers[2].id, positionId: positions['Боцман'].id },
          { crewMemberId: crewCm.id, positionId: positions['Механик'].id },
          { crewMemberId: crewMembers[3].id, positionId: positions['Матрос'].id },
          { crewMemberId: crewMembers[4].id, positionId: positions['Матрос'].id },
          { crewMemberId: crewMembers[5].id, positionId: positions['Рыбмастер'].id },
        ],
      },
      bankVisits: {
        create: [
          { bankId: banks['Банка Нордкап'].id, arrivalDate: new Date('2025-04-30'), departureDate: new Date('2025-05-03'), fishQuality: 'excellent' },
          { bankId: banks['Мурманская банка'].id, arrivalDate: new Date('2025-05-05'), departureDate: new Date('2025-05-08'), fishQuality: 'good' },
          { bankId: banks['Демидовская банка'].id, arrivalDate: new Date('2025-05-10'), fishQuality: 'good' },
        ],
      },
    },
  });
  // Catches for active trip
  await prisma.catch.createMany({
    data: [
      { tripId: activeTrip.id, bankId: banks['Банка Нордкап'].id, speciesId: species['Треска'].id, weightKg: 14000 },
      { tripId: activeTrip.id, bankId: banks['Банка Нордкап'].id, speciesId: species['Пикша'].id, weightKg: 5200 },
      { tripId: activeTrip.id, bankId: banks['Мурманская банка'].id, speciesId: species['Треска'].id, weightKg: 8200 },
      { tripId: activeTrip.id, bankId: banks['Мурманская банка'].id, speciesId: species['Сайда'].id, weightKg: 3100 },
      { tripId: activeTrip.id, bankId: banks['Мурманская банка'].id, speciesId: species['Мойва'].id, weightKg: 4200 },
      { tripId: activeTrip.id, bankId: banks['Демидовская банка'].id, speciesId: species['Треска'].id, weightKg: 3000 },
      { tripId: activeTrip.id, bankId: banks['Демидовская банка'].id, speciesId: species['Пикша'].id, weightKg: 5200 },
      { tripId: activeTrip.id, bankId: banks['Демидовская банка'].id, speciesId: species['Мойва'].id, weightKg: 3000 },
    ],
  });

  // Completed trip — Баренцев Странник
  const trip2 = await prisma.trip.create({
    data: {
      code: 'РЕЙ-2025-044',
      vesselId: vessels[1].id,
      departureDate: new Date('2025-04-10'),
      returnDate: new Date('2025-04-24'),
      status: 'completed',
      crew: {
        create: [
          { crewMemberId: crewMembers[6].id, positionId: positions['Капитан'].id },
          { crewMemberId: crewCm.id, positionId: positions['Механик'].id },
          { crewMemberId: crewMembers[7].id, positionId: positions['Матрос'].id },
          { crewMemberId: crewMembers[8].id, positionId: positions['Кок'].id },
        ],
      },
      bankVisits: {
        create: [
          { bankId: banks['Гусиная банка'].id, arrivalDate: new Date('2025-04-12'), departureDate: new Date('2025-04-18'), fishQuality: 'good' },
          { bankId: banks['Копытовская банка'].id, arrivalDate: new Date('2025-04-19'), departureDate: new Date('2025-04-22'), fishQuality: 'excellent' },
        ],
      },
    },
  });
  await prisma.catch.createMany({
    data: [
      { tripId: trip2.id, bankId: banks['Гусиная банка'].id, speciesId: species['Сельдь'].id, weightKg: 18500 },
      { tripId: trip2.id, bankId: banks['Гусиная банка'].id, speciesId: species['Мойва'].id, weightKg: 8200 },
      { tripId: trip2.id, bankId: banks['Копытовская банка'].id, speciesId: species['Треска'].id, weightKg: 9200 },
      { tripId: trip2.id, bankId: banks['Копытовская банка'].id, speciesId: species['Пикша'].id, weightKg: 6000 },
    ],
  });

  // Completed trip — Северный Охотник (history)
  const trip3 = await prisma.trip.create({
    data: {
      code: 'РЕЙ-2025-038',
      vesselId: vessels[0].id,
      departureDate: new Date('2025-03-01'),
      returnDate: new Date('2025-03-18'),
      status: 'completed',
      crew: {
        create: [
          { crewMemberId: captainCm.id, positionId: positions['Капитан'].id },
          { crewMemberId: crewCm.id, positionId: positions['Механик'].id },
          { crewMemberId: crewMembers[2].id, positionId: positions['Боцман'].id },
          { crewMemberId: crewMembers[3].id, positionId: positions['Матрос'].id },
        ],
      },
      bankVisits: {
        create: [
          { bankId: banks['Мурманская банка'].id, arrivalDate: new Date('2025-03-03'), departureDate: new Date('2025-03-09'), fishQuality: 'good' },
          { bankId: banks['Шпицбергенская мелководная'].id, arrivalDate: new Date('2025-03-11'), departureDate: new Date('2025-03-16'), fishQuality: 'poor' },
        ],
      },
    },
  });
  await prisma.catch.createMany({
    data: [
      { tripId: trip3.id, bankId: banks['Мурманская банка'].id, speciesId: species['Треска'].id, weightKg: 12000 },
      { tripId: trip3.id, bankId: banks['Мурманская банка'].id, speciesId: species['Минтай'].id, weightKg: 5800 },
      { tripId: trip3.id, bankId: banks['Шпицбергенская мелководная'].id, speciesId: species['Сельдь'].id, weightKg: 5000 },
    ],
  });

  // Older trip
  const trip4 = await prisma.trip.create({
    data: {
      code: 'РЕЙ-2025-021',
      vesselId: vessels[3].id,
      departureDate: new Date('2025-02-05'),
      returnDate: new Date('2025-02-19'),
      status: 'completed',
      crew: {
        create: [
          { crewMemberId: crewMembers[6].id, positionId: positions['Капитан'].id },
          { crewMemberId: crewMembers[5].id, positionId: positions['Боцман'].id },
          { crewMemberId: crewMembers[4].id, positionId: positions['Матрос'].id },
        ],
      },
      bankVisits: {
        create: [
          { bankId: banks['Демидовская банка'].id, arrivalDate: new Date('2025-02-07'), departureDate: new Date('2025-02-15'), fishQuality: 'good' },
        ],
      },
    },
  });
  await prisma.catch.createMany({
    data: [
      { tripId: trip4.id, bankId: banks['Демидовская банка'].id, speciesId: species['Палтус'].id, weightKg: 4500 },
      { tripId: trip4.id, bankId: banks['Демидовская банка'].id, speciesId: species['Треска'].id, weightKg: 7300 },
    ],
  });

  console.log('[seed] Done!');
  console.log(`
    Logins:
      Admin:   admin@flotiliya.ru   / password123
      Captain: captain@flotiliya.ru / password123
      Crew:    crew@flotiliya.ru    / password123
  `);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
