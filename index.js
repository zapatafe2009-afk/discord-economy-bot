require('dotenv').config();
const { Client, GatewayIntentBits, ChannelType } = require('discord.js');
const Economy = require('./economy');

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent] });

const PREFIX = '!';

client.once('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  try {
    // Asegurar que el usuario existe
    await Economy.getOrCreateUser(message.author.id, message.author.username);

    switch (command) {
      case 'balance':
      case 'dinero':
        await handleBalance(message);
        break;

      case 'salario':
        await handleSalary(message);
        break;

      case 'transferir':
      case 'enviar':
        await handleTransfer(message, args);
        break;

      case 'top':
      case 'ranking':
        await handleLeaderboard(message);
        break;

      case 'depositar':
        await handleDeposit(message, args);
        break;

      case 'retirar':
        await handleWithdraw(message, args);
        break;

      case 'ayuda':
      case 'help':
        await handleHelp(message);
        break;

      case 'perfil':
        await handleProfile(message);
        break;

      default:
        message.reply('❌ Comando no reconocido. Usa `!ayuda` para ver los comandos disponibles.');
    }
  } catch (error) {
    console.error(error);
    message.reply(`❌ Error: ${error.message}`);
  }
});

async function handleBalance(message) {
  const balance = await Economy.getBalance(message.author.id);
  const total = balance.balance + balance.bank;

  const embed = {
    color: 0x00ff00,
    title: `💰 Balance de ${message.author.username}`,
    fields: [
      { name: 'Dinero en mano', value: `${balance.balance.toFixed(2)}€`, inline: true },
      { name: 'Dinero en banco', value: `${balance.bank.toFixed(2)}€`, inline: true },
      { name: 'Total', value: `${total.toFixed(2)}€`, inline: false }
    ],
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleSalary(message) {
  const amount = await Economy.giveSalary(message.author.id);

  const embed = {
    color: 0x00ff00,
    title: '💵 Salario recibido',
    description: `Has recibido **${amount}€** como salario.`,
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleTransfer(message, args) {
  if (args.length < 2) {
    message.reply('❌ Uso: `!transferir <@usuario> <cantidad>`');
    return;
  }

  const target = message.mentions.users.first();
  const amount = parseFloat(args[1]);

  if (!target) {
    message.reply('❌ Debes mencionar a un usuario.');
    return;
  }

  if (isNaN(amount) || amount <= 0) {
    message.reply('❌ La cantidad debe ser un número positivo.');
    return;
  }

  if (message.author.id === target.id) {
    message.reply('❌ No puedes transferir dinero a ti mismo.');
    return;
  }

  await Economy.removeMoney(message.author.id, amount);
  await Economy.addMoney(target.id, amount);

  const embed = {
    color: 0x00ff00,
    title: '✅ Transferencia completada',
    description: `Has transferido **${amount.toFixed(2)}€** a ${target.username}`,
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleLeaderboard(message) {
  const leaderboard = await Economy.getLeaderboard();

  if (leaderboard.length === 0) {
    message.reply('❌ No hay usuarios en el ranking.');
    return;
  }

  let description = '';
  leaderboard.forEach((user, index) => {
    const total = user.balance + user.bank;
    description += `**${index + 1}.** ${user.username} - ${total.toFixed(2)}€\n`;
  });

  const embed = {
    color: 0xffd700,
    title: '🏆 Top 10 usuarios más ricos',
    description: description,
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleDeposit(message, args) {
  if (args.length === 0) {
    message.reply('❌ Uso: `!depositar <cantidad>`');
    return;
  }

  const amount = parseFloat(args[0]);

  if (isNaN(amount) || amount <= 0) {
    message.reply('❌ La cantidad debe ser un número positivo.');
    return;
  }

  await Economy.deposit(message.author.id, amount);

  const embed = {
    color: 0x0099ff,
    title: '🏦 Depósito realizado',
    description: `Has depositado **${amount.toFixed(2)}€** en el banco.`,
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleWithdraw(message, args) {
  if (args.length === 0) {
    message.reply('❌ Uso: `!retirar <cantidad>`');
    return;
  }

  const amount = parseFloat(args[0]);

  if (isNaN(amount) || amount <= 0) {
    message.reply('❌ La cantidad debe ser un número positivo.');
    return;
  }

  await Economy.withdraw(message.author.id, amount);

  const embed = {
    color: 0x0099ff,
    title: '🏦 Retiro realizado',
    description: `Has retirado **${amount.toFixed(2)}€** del banco.`,
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleHelp(message) {
  const embed = {
    color: 0x5865f2,
    title: '📋 Comandos disponibles',
    fields: [
      {
        name: '💰 Economía',
        value: '`!balance` - Ver tu balance\n`!salario` - Recibir salario (cada hora)\n`!transferir <@usuario> <cantidad>` - Transferir dinero\n`!depositar <cantidad>` - Guardar dinero en banco\n`!retirar <cantidad>` - Retirar dinero del banco'
      },
      {
        name: '🏆 Rankings',
        value: '`!top` - Ver el ranking de usuarios más ricos'
      },
      {
        name: '👤 Perfil',
        value: '`!perfil` - Ver tu perfil de economía'
      }
    ],
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

async function handleProfile(message) {
  const user = await Economy.getOrCreateUser(message.author.id, message.author.username);
  const balance = await Economy.getBalance(message.author.id);
  const total = balance.balance + balance.bank;

  const embed = {
    color: 0x9c27b0,
    title: `👤 Perfil de ${user.username}`,
    thumbnail: { url: message.author.displayAvatarURL() },
    fields: [
      { name: 'Dinero en mano', value: `${balance.balance.toFixed(2)}€`, inline: true },
      { name: 'Dinero en banco', value: `${balance.bank.toFixed(2)}€`, inline: true },
      { name: 'Total', value: `${total.toFixed(2)}€`, inline: false },
      { name: 'Total ganado', value: `${user.totalEarned.toFixed(2)}€`, inline: true }
    ],
    timestamp: new Date()
  };

  message.reply({ embeds: [embed] });
}

client.login(process.env.DISCORD_TOKEN);
