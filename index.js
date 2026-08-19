const { Client, GatewayIntentBits, PermissionFlagsBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const http = require('http');

// 1. HTTP Web Server to satisfy Render's port binding requirements and keep the service live
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot is running alive and well!');
});

// Render injects a dynamic PORT environment variable automatically
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`📡 Web server listening on port ${PORT} to pass Render health checks.`);
});

// 2. Initialize Discord Client with necessary intent architectures
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildBans
    ]
});

// Define slash command metadata matching your exact /massunban structure
const commands = [
    new SlashCommandBuilder()
        .setName('massunban')
        .setDescription('Permanently unbans every single member currently inside the server ban ledger')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

client.on('ready', async () => {
    console.log(`🚀 Success: Bot logged in securely as ${client.user.tag}`);
    
    // Register the slash command globally across your system applications infrastructure
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
    try {
        console.log('🔄 Syncing slash commands globally with Discord servers...');
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );
        console.log('✅ Global slash commands successfully initialized.');
    } catch (error) {
        console.error('❌ Failed to register global application slash commands:', error);
    }
});

client.on('interactionCreate', async (interaction) => {
    // Drop interactions that do not utilize chat commands
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'massunban') {
        // Enforce strict administrative permission parameters
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: "🛑 Execution denied: You require Administrator privileges.", ephemeral: true });
        }

        try {
            // Defer early to bypass Discord's 3-second application timeout limit
            await interaction.deferReply();
            
            console.log(`Processing unban request initiated on server: ${interaction.guild.name}`);
            const bans = await interaction.guild.bans.fetch();
            
            if (bans.size === 0) {
                return interaction.editReply("ℹ️ The ban log is completely empty. No actions required.");
            }

            await interaction.editReply(`🔄 Located ${bans.size} restricted accounts. Beginning sequential unban extraction loop...`);

            let unbanCount = 0;
            for (const ban of bans.values()) {
                try {
                    await interaction.guild.bans.remove(ban.user.id, "Mass unban sequence executed via system automation tool.");
                    unbanCount++;
                    console.log(`Unbanned user: ${ban.user.username} (${ban.user.id})`);
                } catch (apiErr) {
                    console.error(`Could not remove ban for ID ${ban.user.id}:`, apiErr.message);
                }
                
                // Crucial 1.5-second sleep block to protect your bot from global API rate limits
                await new Promise(resolve => setTimeout(resolve, 1500));
            }

            await interaction.followUp(`🎉 Task Complete! Successfully cleared restriction records for **${unbanCount}** accounts.`);
        } catch (error) {
            console.error('Fatal error running unban operation:', error);
            if (interaction.deferred) {
                await interaction.editReply("❌ Execution error encountered while pulling server ban ledgers.");
            } else {
                await interaction.reply({ content: "❌ Execution error encountered while pulling server ban ledgers.", ephemeral: true });
            }
        }
    }
});

// Deploy runtime operations using secure dashboard credentials 
client.login(process.env.DISCORD_TOKEN);
