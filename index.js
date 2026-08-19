const { Client, GatewayIntentBits, PermissionFlagsBits, REST, Routes, SlashCommandBuilder } = require('discord.js');

// Initialize client with minimal necessary permissions for slash commands and bans
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildBans
    ]
});

// Define the /massunban slash command metadata
const commands = [
    new SlashCommandBuilder()
        .setName('massunban')
        .setDescription('Permanently unbans every single member currently inside the server ban ledger')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

client.on('ready', async () => {
    console.log(`🚀 Success: Bot logged in securely as ${client.user.tag}`);
    
    // Register the slash command globally across all server instances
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
    // Only proceed if interaction is a chat input slash command
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'massunban') {
        // Double-check permissions layer for high security
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: "🛑 Execution denied: You require Administrator privileges.", ephemeral: true });
        }

        try {
            // Acknowledge the interaction early to prevent Discord's 3-second timeout error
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
                } catch (apiErr) {
                    console.error(`Could not remove ban for ID ${ban.user.id}:`, apiErr.message);
                }
                
                // Essential 1.5-second sleep block to avoid crashing due to global API rate limitations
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

// Boot using secure environment variable passed down from Render infrastructure dashboards
client.login(process.env.DISCORD_TOKEN);
